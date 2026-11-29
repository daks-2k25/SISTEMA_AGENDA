import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { nextWeekdayOnOrAfter, todayISO, weekdayISO, type RuleDTO } from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService, type GenerationResult } from '../scheduling/generation.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';
import { toRuleDTO } from './client.mapper.js';
import type { CreateRuleDto, UpdateRuleDto } from './clients.dto.js';

export interface RuleMutationResult {
  rule: RuleDTO | null;
  regeneration: GenerationResult & { deleted: number };
}

@Injectable()
export class RulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
  ) {}

  private alignAnchor(anchor: string | undefined, weekday: number): string {
    const base = anchor ?? todayISO();
    return weekdayISO(base) === weekday ? base : nextWeekdayOnOrAfter(base, weekday);
  }

  private async load(id: string): Promise<RuleDTO> {
    const row = await this.prisma.scheduleRule.findUnique({ where: { id }, include: { extras: true } });
    if (!row) throw new NotFoundException('Regra não encontrada');
    return toRuleDTO(row);
  }

  async create(clientId: string, dto: CreateRuleDto): Promise<RuleMutationResult> {
    const client = await this.prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundException('Cliente não encontrada');
    const startDate = dto.startDate ?? todayISO();
    if (dto.endDate && dto.endDate < startDate) {
      throw new BadRequestException('A data de fim precisa ser depois da data de início');
    }
    const rule = await this.prisma.scheduleRule.create({
      data: {
        clientId,
        weekday: dto.weekday,
        intervalWeeks: dto.intervalWeeks,
        anchorDate: toDbDate(this.alignAnchor(dto.anchorDate, dto.weekday)),
        startTime: dto.startTime,
        priceCents: dto.priceCents,
        startDate: toDbDate(startDate),
        endDate: dto.endDate ? toDbDate(dto.endDate) : null,
        active: dto.active ?? true,
        extras: { create: (dto.extras ?? []).map((e) => ({ description: e.description, priceCents: e.priceCents })) },
      },
    });
    const regeneration = await this.generation.regenerateRule(rule.id);
    return { rule: await this.load(rule.id), regeneration };
  }

  async update(id: string, dto: UpdateRuleDto): Promise<RuleMutationResult> {
    const current = await this.prisma.scheduleRule.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Regra não encontrada');
    const weekday = dto.weekday ?? current.weekday;
    const startDate = dto.startDate ?? fromDbDate(current.startDate);
    const endDate = dto.endDate === undefined ? fromDbDate(current.endDate) : dto.endDate;
    if (endDate && endDate < startDate) {
      throw new BadRequestException('A data de fim precisa ser depois da data de início');
    }
    const anchor =
      dto.anchorDate !== undefined || dto.weekday !== undefined
        ? this.alignAnchor(dto.anchorDate ?? fromDbDate(current.anchorDate), weekday)
        : fromDbDate(current.anchorDate);

    await this.prisma.$transaction(async (tx) => {
      await tx.scheduleRule.update({
        where: { id },
        data: {
          weekday,
          intervalWeeks: dto.intervalWeeks,
          anchorDate: toDbDate(anchor),
          startTime: dto.startTime,
          priceCents: dto.priceCents,
          startDate: toDbDate(startDate),
          endDate: endDate ? toDbDate(endDate) : null,
          active: dto.active,
        },
      });
      if (dto.extras) {
        await tx.ruleExtra.deleteMany({ where: { ruleId: id } });
        if (dto.extras.length) {
          await tx.ruleExtra.createMany({
            data: dto.extras.map((e) => ({ ruleId: id, description: e.description, priceCents: e.priceCents })),
          });
        }
      }
    });
    const regeneration = await this.generation.regenerateRule(id);
    return { rule: await this.load(id), regeneration };
  }

  async remove(id: string): Promise<RuleMutationResult> {
    const current = await this.prisma.scheduleRule.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Regra não encontrada');
    // Desativa primeiro: a regeneração apaga só os futuros agendados e não modificados.
    await this.prisma.scheduleRule.update({ where: { id }, data: { active: false } });
    const regeneration = await this.generation.regenerateRule(id);
    // O histórico continua (ruleId vira null).
    await this.prisma.scheduleRule.delete({ where: { id } });
    return { rule: null, regeneration };
  }
}
