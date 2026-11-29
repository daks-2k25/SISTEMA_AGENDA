import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { addDaysISO, todayISO, type ISODate } from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { fromDbDate, maxISO, toDbDate } from '../common/dates.js';
import { planOccurrences, planRegeneration, type DateRange, type RecurrenceRule } from './recurrence.js';

const STATE_KEY = 'generatedUntil';
export const DEFAULT_HORIZON_DAYS = 56; // 8 semanas
const MAX_HORIZON_DAYS = 400;

type RuleWithExtras = {
  id: string;
  clientId: string;
  weekday: number;
  intervalWeeks: number;
  anchorDate: Date;
  startDate: Date;
  endDate: Date | null;
  startTime: string;
  priceCents: number;
  active: boolean;
  extras: { description: string; priceCents: number }[];
  client: { active: boolean };
};

export interface GenerationResult {
  created: number;
  /** Datas que não foram geradas por causa de folgas */
  skipped: Array<{ ruleId: string; date: ISODate }>;
}

function toRecurrence(rule: RuleWithExtras): RecurrenceRule {
  return {
    weekday: rule.weekday,
    intervalWeeks: rule.intervalWeeks,
    anchorDate: fromDbDate(rule.anchorDate),
    startDate: fromDbDate(rule.startDate),
    endDate: fromDbDate(rule.endDate),
  };
}

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(private readonly prisma: PrismaService) {}

  defaultHorizon(today = todayISO()): ISODate {
    return addDaysISO(today, DEFAULT_HORIZON_DAYS);
  }

  async getGeneratedUntil(): Promise<ISODate | null> {
    const row = await this.prisma.appState.findUnique({ where: { key: STATE_KEY } });
    return row?.value ?? null;
  }

  private async setGeneratedUntil(value: ISODate) {
    await this.prisma.appState.upsert({
      where: { key: STATE_KEY },
      create: { key: STATE_KEY, value },
      update: { value },
    });
  }

  private async loadTimeOffs(from: ISODate, to: ISODate): Promise<DateRange[]> {
    const rows = await this.prisma.timeOff.findMany({
      where: { startDate: { lte: toDbDate(to) }, endDate: { gte: toDbDate(from) } },
    });
    return rows.map((r) => ({ startDate: fromDbDate(r.startDate), endDate: fromDbDate(r.endDate) }));
  }

  /**
   * Materializa as ocorrências das regras ativas até `until` (padrão: hoje + 8 semanas).
   * Idempotente: a chave única (ruleId, originalDate) impede duplicatas.
   * Se o período já foi gerado, não faz nada (a menos que `force`).
   */
  async ensureAppointmentsUntil(until?: ISODate, opts: { force?: boolean } = {}): Promise<GenerationResult> {
    const today = todayISO();
    const target = until ?? this.defaultHorizon(today);
    const cappedTarget = target > addDaysISO(today, MAX_HORIZON_DAYS) ? addDaysISO(today, MAX_HORIZON_DAYS) : target;
    if (cappedTarget < today) return { created: 0, skipped: [] };

    const generatedUntil = await this.getGeneratedUntil();
    if (!opts.force && generatedUntil && generatedUntil >= cappedTarget) return { created: 0, skipped: [] };

    const rules = (await this.prisma.scheduleRule.findMany({
      where: { active: true, client: { active: true } },
      include: { extras: true, client: { select: { active: true } } },
    })) as RuleWithExtras[];

    const result = await this.generateForRules(rules, today, cappedTarget);
    await this.setGeneratedUntil(maxISO(generatedUntil ?? cappedTarget, cappedTarget));
    if (result.created) this.logger.log(`Gerados ${result.created} atendimentos até ${cappedTarget}`);
    return result;
  }

  /**
   * Cria (se ainda não existirem) as ocorrências das regras no período [from, to].
   */
  private async generateForRules(rules: RuleWithExtras[], from: ISODate, to: ISODate): Promise<GenerationResult> {
    const timeOffs = await this.loadTimeOffs(from, to);
    const skipped: GenerationResult['skipped'] = [];
    const candidates: Array<{ rule: RuleWithExtras; date: ISODate }> = [];

    for (const rule of rules) {
      const plan = planOccurrences(toRecurrence(rule), from, to, timeOffs);
      plan.skipped.forEach((date) => skipped.push({ ruleId: rule.id, date }));
      plan.dates.forEach((date) => candidates.push({ rule, date }));
    }
    const created = await this.insertOccurrences(candidates);
    return { created, skipped };
  }

  private async insertOccurrences(candidates: Array<{ rule: RuleWithExtras; date: ISODate }>): Promise<number> {
    if (!candidates.length) return 0;

    const rows = candidates.map(({ rule, date }) => ({
      id: randomUUID(),
      clientId: rule.clientId,
      ruleId: rule.id,
      date: toDbDate(date),
      originalDate: toDbDate(date),
      startTime: rule.startTime,
      priceCents: rule.priceCents,
      extras: rule.extras,
    }));

    await this.prisma.appointment.createMany({
      data: rows.map(({ extras: _extras, ...row }) => row),
      skipDuplicates: true,
    });

    // Descobre quais linhas foram de fato inseridas (as outras já existiam) para copiar os extras.
    const inserted = await this.prisma.appointment.findMany({
      where: { id: { in: rows.map((r) => r.id) } },
      select: { id: true },
    });
    const insertedIds = new Set(inserted.map((r) => r.id));
    const extras = rows
      .filter((r) => insertedIds.has(r.id))
      .flatMap((r) =>
        r.extras.map((e) => ({ appointmentId: r.id, description: e.description, priceCents: e.priceCents })),
      );
    if (extras.length) await this.prisma.appointmentExtra.createMany({ data: extras });
    return insertedIds.size;
  }

  /**
   * Depois de criar/editar/desativar uma regra: apaga só as ocorrências futuras AGENDADAS,
   * não modificadas e não pagas, e recria conforme a regra atual.
   */
  async regenerateRule(ruleId: string): Promise<GenerationResult & { deleted: number }> {
    const today = todayISO();
    const generatedUntil = await this.getGeneratedUntil();
    const horizon = maxISO(generatedUntil ?? this.defaultHorizon(today), this.defaultHorizon(today));

    const rule = (await this.prisma.scheduleRule.findUnique({
      where: { id: ruleId },
      include: { extras: true, client: { select: { active: true } } },
    })) as RuleWithExtras | null;
    if (!rule) return { created: 0, deleted: 0, skipped: [] };

    const existing = await this.prisma.appointment.findMany({
      where: { ruleId, date: { gte: toDbDate(today) } },
      select: {
        id: true,
        date: true,
        originalDate: true,
        status: true,
        modifiedManually: true,
        paymentStatus: true,
      },
    });
    const timeOffs = await this.loadTimeOffs(today, horizon);
    const plan = planRegeneration(
      { ...toRecurrence(rule), active: rule.active && rule.client.active },
      existing.map((e) => ({ ...e, date: fromDbDate(e.date), originalDate: fromDbDate(e.originalDate) })),
      today,
      horizon,
      timeOffs,
    );

    if (plan.deleteIds.length) {
      await this.prisma.appointment.deleteMany({ where: { id: { in: plan.deleteIds } } });
    }
    const created = await this.insertOccurrences(plan.createDates.map((date) => ({ rule, date })));
    return {
      created,
      deleted: plan.deleteIds.length,
      skipped: plan.skipped.map((date) => ({ ruleId, date })),
    };
  }

  /** Regenera todas as regras de um cliente (ex.: cliente ativado/desativado). */
  async regenerateClient(clientId: string) {
    const rules = await this.prisma.scheduleRule.findMany({ where: { clientId }, select: { id: true } });
    for (const r of rules) await this.regenerateRule(r.id);
  }
}
