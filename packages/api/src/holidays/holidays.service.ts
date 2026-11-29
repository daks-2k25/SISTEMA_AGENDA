import { Injectable, Logger } from '@nestjs/common';
import { todayISO, type HolidayDTO, type ISODate } from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { fromDbDate, toDbDate } from '../common/dates.js';

const RETRY_AFTER_MS = 60 * 60 * 1000;

@Injectable()
export class HolidaysService {
  private readonly logger = new Logger(HolidaysService.name);
  private static failedAt = new Map<number, number>();
  private static inflight = new Map<number, Promise<void>>();

  constructor(private readonly prisma: PrismaService) {}

  /** Garante feriados do ano no cache. Se a BrasilAPI falhar, segue sem quebrar. */
  async ensureYear(year: number): Promise<void> {
    const count = await this.prisma.holiday.count({ where: { year } });
    if (count > 0) return;
    const failed = HolidaysService.failedAt.get(year);
    if (failed && Date.now() - failed < RETRY_AFTER_MS) return;

    let pending = HolidaysService.inflight.get(year);
    if (!pending) {
      pending = this.fetchYear(year).finally(() => HolidaysService.inflight.delete(year));
      HolidaysService.inflight.set(year, pending);
    }
    await pending;
  }

  private async fetchYear(year: number): Promise<void> {
    try {
      const res = await fetch(`https://brasilapi.com.br/api/feriados/v1/${year}`, {
        signal: AbortSignal.timeout(6000),
        headers: { accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`BrasilAPI respondeu ${res.status}`);
      const data = (await res.json()) as Array<{ date: string; name: string; type?: string }>;
      const rows = data
        .filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date))
        .map((h) => ({ date: toDbDate(h.date), name: h.name, type: h.type ?? 'national', year }));
      if (rows.length) await this.prisma.holiday.createMany({ data: rows, skipDuplicates: true });
      HolidaysService.failedAt.delete(year);
    } catch (err) {
      HolidaysService.failedAt.set(year, Date.now());
      this.logger.warn(`Não foi possível buscar feriados de ${year}: ${(err as Error).message}`);
    }
  }

  /** Feriados no período. Busca sob demanda o ano atual e o próximo (e os do período, se estiverem perto). */
  async list(from: ISODate, to: ISODate): Promise<HolidayDTO[]> {
    const currentYear = Number(todayISO().slice(0, 4));
    const years = new Set<number>();
    for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
      if (y >= currentYear - 1 && y <= currentYear + 1) years.add(y);
    }
    await Promise.all([...years].map((y) => this.ensureYear(y)));
    const rows = await this.prisma.holiday.findMany({
      where: { date: { gte: toDbDate(from), lte: toDbDate(to) } },
      orderBy: { date: 'asc' },
    });
    return rows.map((h) => ({ date: fromDbDate(h.date), name: h.name, type: h.type }));
  }
}
