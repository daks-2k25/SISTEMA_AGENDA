import { Injectable } from '@nestjs/common';
import {
  addDaysISO,
  addMonthsISO,
  diffDaysISO,
  endOfMonthISO,
  formatShortDate,
  MONTH_NAMES,
  startOfMonthISO,
  startOfWeekISO,
  todayISO,
  type AppointmentDTO,
  type ExpenseCategory,
  type ExpenseDTO,
  type FinanceSeriesPoint,
  type FinanceSummary,
  type ISODate,
} from '@app/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { GenerationService } from '../scheduling/generation.service.js';
import { toDbDate } from '../common/dates.js';
import { appointmentInclude, toAppointmentDTO } from '../appointments/appointment.mapper.js';
import { toExpenseDTO } from './expenses.service.js';

export interface FinanceData {
  summary: FinanceSummary;
  appointments: AppointmentDTO[];
  expenses: ExpenseDTO[];
}

const CATEGORY_ORDER: ExpenseCategory[] = ['GASOLINA', 'PRODUTOS', 'ALIMENTACAO', 'TRANSPORTE', 'OUTROS'];

function buildBuckets(from: ISODate, to: ISODate, granularity: 'week' | 'month'): FinanceSeriesPoint[] {
  const out: FinanceSeriesPoint[] = [];
  if (granularity === 'week') {
    for (let start = startOfWeekISO(from); start <= to; start = addDaysISO(start, 7)) {
      out.push({ label: formatShortDate(start), from: start, to: addDaysISO(start, 6), receivedCents: 0, expensesCents: 0 });
    }
  } else {
    for (let start = startOfMonthISO(from); start <= to; start = addMonthsISO(start, 1)) {
      const label = `${MONTH_NAMES[Number(start.slice(5, 7)) - 1].slice(0, 3)}/${start.slice(2, 4)}`;
      out.push({ label, from: start, to: endOfMonthISO(start), receivedCents: 0, expensesCents: 0 });
    }
  }
  return out;
}

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generation: GenerationService,
  ) {}

  async data(from: ISODate, to: ISODate): Promise<FinanceData> {
    if (to >= todayISO()) await this.generation.ensureAppointmentsUntil(to);

    const [apptRows, expenseRows] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { date: { gte: toDbDate(from), lte: toDbDate(to) }, status: { not: 'CANCELADO' } },
        include: appointmentInclude,
        orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      }),
      this.prisma.expense.findMany({
        where: { date: { gte: toDbDate(from), lte: toDbDate(to) } },
        orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);
    const appointments = apptRows.map((r) => toAppointmentDTO(r));
    const expenses = expenseRows.map(toExpenseDTO);

    let receivedCents = 0;
    let receivableCents = 0;
    let expectedCents = 0;
    const byClient = new Map<string, FinanceSummary['byClient'][number]>();
    for (const a of appointments) {
      expectedCents += a.totalCents;
      const paid = a.paymentStatus === 'PAGO';
      if (paid) receivedCents += a.totalCents;
      else if (a.status === 'FEITO') receivableCents += a.totalCents;
      let c = byClient.get(a.clientId);
      if (!c) {
        c = { clientId: a.clientId, name: a.client.name, receivedCents: 0, expectedCents: 0, count: 0 };
        byClient.set(a.clientId, c);
      }
      c.expectedCents += a.totalCents;
      c.count += 1;
      if (paid) c.receivedCents += a.totalCents;
    }

    const byCategory = new Map<ExpenseCategory, number>();
    let expensesCents = 0;
    for (const e of expenses) {
      expensesCents += e.amountCents;
      byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amountCents);
    }

    const granularity = diffDaysISO(to, from) <= 62 ? 'week' : 'month';
    const series = buildBuckets(from, to, granularity);
    const bucketFor = (d: ISODate) => series.find((b) => d >= b.from && d <= b.to);
    for (const a of appointments) {
      if (a.paymentStatus === 'PAGO') {
        const b = bucketFor(a.date);
        if (b) b.receivedCents += a.totalCents;
      }
    }
    for (const e of expenses) {
      const b = bucketFor(e.date);
      if (b) b.expensesCents += e.amountCents;
    }

    const summary: FinanceSummary = {
      from,
      to,
      receivedCents,
      receivableCents,
      expectedCents,
      expensesCents,
      profitCents: receivedCents - expensesCents,
      expensesByCategory: CATEGORY_ORDER.filter((c) => byCategory.has(c)).map((category) => ({
        category,
        totalCents: byCategory.get(category)!,
      })),
      byClient: [...byClient.values()].sort((a, b) => b.expectedCents - a.expectedCents),
      granularity,
      series,
    };
    return { summary, appointments, expenses };
  }

  async summary(from: ISODate, to: ISODate): Promise<FinanceSummary> {
    return (await this.data(from, to)).summary;
  }
}
