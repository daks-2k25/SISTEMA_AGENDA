import { WEEKDAY_NAMES, formatBRL, type RuleDTO } from '@app/shared';

export function ruleSummary(r: RuleDTO): string {
  const freq = r.intervalWeeks === 1 ? 'toda semana' : r.intervalWeeks === 2 ? 'a cada 15 dias' : `a cada ${r.intervalWeeks} semanas`;
  const total = r.priceCents + r.extras.reduce((acc, e) => acc + e.priceCents, 0);
  return `${WEEKDAY_NAMES[r.weekday]} · ${freq} · ${r.startTime} · ${formatBRL(total)}`;
}
