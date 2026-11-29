import { addDaysISO, diffDaysISO, nextWeekdayOnOrAfter, type ISODate } from '@app/shared';

/**
 * Lógica pura de recorrência (sem banco) — coberta por testes unitários.
 */

export interface RecurrenceRule {
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** 1 = toda semana, 2 = a cada 15 dias, ... */
  intervalWeeks: number;
  /** Uma data em que ela vai (define a paridade quinzenal) */
  anchorDate: ISODate;
  startDate: ISODate;
  endDate: ISODate | null;
}

export interface DateRange {
  startDate: ISODate;
  endDate: ISODate;
}

export function isDateInRanges(date: ISODate, ranges: DateRange[]): boolean {
  return ranges.some((r) => date >= r.startDate && date <= r.endDate);
}

/** Todas as datas da regra dentro de [from, to] (inclusive), sem considerar folgas. */
export function computeOccurrenceDates(rule: RecurrenceRule, from: ISODate, to: ISODate): ISODate[] {
  const interval = Math.max(1, Math.floor(rule.intervalWeeks || 1));
  const start = from > rule.startDate ? from : rule.startDate;
  const end = rule.endDate && rule.endDate < to ? rule.endDate : to;
  if (start > end) return [];

  // A âncora sempre é alinhada ao dia da semana da regra.
  const anchor = nextWeekdayOnOrAfter(rule.anchorDate, rule.weekday);
  let current = nextWeekdayOnOrAfter(start, rule.weekday);

  const weeksFromAnchor = diffDaysISO(current, anchor) / 7;
  const offset = ((weeksFromAnchor % interval) + interval) % interval;
  if (offset !== 0) current = addDaysISO(current, (interval - offset) * 7);

  const out: ISODate[] = [];
  while (current <= end) {
    out.push(current);
    current = addDaysISO(current, interval * 7);
  }
  return out;
}

export interface OccurrencePlan {
  /** Datas que devem existir como atendimento */
  dates: ISODate[];
  /** Datas que cairiam numa folga e não foram geradas */
  skipped: ISODate[];
}

export function planOccurrences(
  rule: RecurrenceRule,
  from: ISODate,
  to: ISODate,
  timeOffs: DateRange[],
): OccurrencePlan {
  const dates: ISODate[] = [];
  const skipped: ISODate[] = [];
  for (const d of computeOccurrenceDates(rule, from, to)) {
    if (isDateInRanges(d, timeOffs)) skipped.push(d);
    else dates.push(d);
  }
  return { dates, skipped };
}

/** Atendimento existente, do ponto de vista da regeneração. */
export interface ExistingOccurrence {
  id: string;
  date: ISODate;
  originalDate: ISODate | null;
  status: 'AGENDADO' | 'FEITO' | 'CANCELADO';
  modifiedManually: boolean;
  paymentStatus: 'PENDENTE' | 'PAGO';
}

/**
 * Pode ser apagado/recriado ao editar a regra?
 * Só futuras (a partir de hoje), AGENDADAS, não modificadas e não pagas.
 */
export function isRegenerable(occ: ExistingOccurrence, today: ISODate): boolean {
  return (
    occ.date >= today &&
    occ.status === 'AGENDADO' &&
    !occ.modifiedManually &&
    occ.paymentStatus === 'PENDENTE'
  );
}

export interface RegenerationPlan {
  deleteIds: string[];
  createDates: ISODate[];
  skipped: ISODate[];
}

/**
 * Calcula o que muda quando uma regra é criada/editada/desativada.
 * - Apaga as ocorrências regeneráveis.
 * - Cria as datas planejadas que não estão "ocupadas" por uma ocorrência preservada
 *   (passada, feita, cancelada, paga ou modificada) com a mesma data original.
 */
export function planRegeneration(
  rule: RecurrenceRule & { active: boolean },
  existing: ExistingOccurrence[],
  today: ISODate,
  horizon: ISODate,
  timeOffs: DateRange[],
): RegenerationPlan {
  const deleteIds: string[] = [];
  const kept = new Set<ISODate>();
  for (const occ of existing) {
    if (isRegenerable(occ, today)) deleteIds.push(occ.id);
    else if (occ.originalDate) kept.add(occ.originalDate);
  }
  if (!rule.active) return { deleteIds, createDates: [], skipped: [] };
  const plan = planOccurrences(rule, today, horizon, timeOffs);
  return {
    deleteIds,
    createDates: plan.dates.filter((d) => !kept.has(d)),
    skipped: plan.skipped,
  };
}
