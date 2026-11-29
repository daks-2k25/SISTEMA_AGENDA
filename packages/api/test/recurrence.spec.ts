import { describe, expect, it } from 'vitest';
import { weekdayISO } from '@app/shared';
import {
  computeOccurrenceDates,
  isRegenerable,
  planOccurrences,
  planRegeneration,
  type ExistingOccurrence,
  type RecurrenceRule,
} from '../src/scheduling/recurrence.js';

const MON = 1;
const WED = 3;

const weekly = (over: Partial<RecurrenceRule> = {}): RecurrenceRule => ({
  weekday: MON,
  intervalWeeks: 1,
  anchorDate: '2025-03-03',
  startDate: '2025-01-01',
  endDate: null,
  ...over,
});

const occ = (over: Partial<ExistingOccurrence> & { date: string }): ExistingOccurrence => ({
  id: `id-${over.date}`,
  originalDate: over.date,
  status: 'AGENDADO',
  modifiedManually: false,
  paymentStatus: 'PENDENTE',
  ...over,
});

describe('recorrência semanal', () => {
  it('gera todas as segundas do período', () => {
    expect(computeOccurrenceDates(weekly(), '2025-03-01', '2025-03-31')).toEqual([
      '2025-03-03',
      '2025-03-10',
      '2025-03-17',
      '2025-03-24',
      '2025-03-31',
    ]);
  });

  it('todas as datas caem no dia da semana da regra', () => {
    const dates = computeOccurrenceDates(weekly({ weekday: 4 }), '2025-01-01', '2025-12-31');
    expect(dates).toHaveLength(52);
    expect(dates.every((d) => weekdayISO(d) === 4)).toBe(true);
  });

  it('período vazio quando from > to', () => {
    expect(computeOccurrenceDates(weekly(), '2025-03-10', '2025-03-01')).toEqual([]);
  });

  it('atravessa a virada do ano', () => {
    expect(computeOccurrenceDates(weekly(), '2025-12-25', '2026-01-10')).toEqual([
      '2025-12-29',
      '2026-01-05',
    ]);
  });
});

describe('recorrência quinzenal com âncora', () => {
  const katie = weekly({ weekday: WED, intervalWeeks: 2, anchorDate: '2025-03-05' });

  it('respeita a paridade da data âncora', () => {
    expect(computeOccurrenceDates(katie, '2025-03-01', '2025-04-30')).toEqual([
      '2025-03-05',
      '2025-03-19',
      '2025-04-02',
      '2025-04-16',
      '2025-04-30',
    ]);
  });

  it('período começando na semana "de folga" pula para a semana certa', () => {
    expect(computeOccurrenceDates(katie, '2025-03-10', '2025-03-31')).toEqual(['2025-03-19']);
  });

  it('funciona com âncora no futuro (antes da âncora também)', () => {
    const rule = { ...katie, anchorDate: '2025-06-04' };
    expect(computeOccurrenceDates(rule, '2025-05-01', '2025-05-31')).toEqual(['2025-05-07', '2025-05-21']);
  });

  it('âncora fora do dia da semana é alinhada para o próximo dia certo', () => {
    // 2025-03-03 é segunda -> alinha para quarta 2025-03-05
    const rule = { ...katie, anchorDate: '2025-03-03' };
    expect(computeOccurrenceDates(rule, '2025-03-01', '2025-03-31')).toEqual(['2025-03-05', '2025-03-19']);
  });

  it('âncoras na mesma paridade geram as mesmas datas', () => {
    const a = computeOccurrenceDates(katie, '2025-01-01', '2025-12-31');
    const b = computeOccurrenceDates({ ...katie, anchorDate: '2025-10-29' }, '2025-01-01', '2025-12-31');
    expect(a).toEqual(b);
  });
});

describe('início e fim da regra', () => {
  it('não gera antes da data de início', () => {
    expect(computeOccurrenceDates(weekly({ startDate: '2025-03-12' }), '2025-03-01', '2025-03-31')).toEqual([
      '2025-03-17',
      '2025-03-24',
      '2025-03-31',
    ]);
  });

  it('não gera depois da data de fim (inclusive no dia do fim)', () => {
    expect(computeOccurrenceDates(weekly({ endDate: '2025-03-17' }), '2025-03-01', '2025-03-31')).toEqual([
      '2025-03-03',
      '2025-03-10',
      '2025-03-17',
    ]);
  });

  it('regra que já acabou não gera nada', () => {
    expect(computeOccurrenceDates(weekly({ endDate: '2025-02-01' }), '2025-03-01', '2025-03-31')).toEqual([]);
  });
});

describe('folgas', () => {
  it('não gera ocorrências dentro da folga e informa as puladas', () => {
    const plan = planOccurrences(weekly(), '2025-03-01', '2025-03-31', [
      { startDate: '2025-03-08', endDate: '2025-03-18' },
    ]);
    expect(plan.dates).toEqual(['2025-03-03', '2025-03-24', '2025-03-31']);
    expect(plan.skipped).toEqual(['2025-03-10', '2025-03-17']);
  });

  it('folga de um dia só', () => {
    const plan = planOccurrences(weekly(), '2025-03-01', '2025-03-15', [
      { startDate: '2025-03-10', endDate: '2025-03-10' },
    ]);
    expect(plan.dates).toEqual(['2025-03-03']);
    expect(plan.skipped).toEqual(['2025-03-10']);
  });
});

describe('idempotência', () => {
  it('calcular duas vezes dá o mesmo resultado', () => {
    const a = planOccurrences(weekly(), '2025-03-01', '2025-04-30', []);
    const b = planOccurrences(weekly(), '2025-03-01', '2025-04-30', []);
    expect(a).toEqual(b);
  });

  it('regenerar uma regra sem mudanças recria exatamente as mesmas datas', () => {
    const rule = { ...weekly(), active: true };
    const today = '2025-03-01';
    const horizon = '2025-03-31';
    const first = planRegeneration(rule, [], today, horizon, []);
    const existing = first.createDates.map((date) => occ({ date }));
    const second = planRegeneration(rule, existing, today, horizon, []);
    expect(second.deleteIds).toHaveLength(existing.length);
    expect(second.createDates).toEqual(first.createDates);
  });

  it('ocorrências preservadas não são duplicadas', () => {
    const rule = { ...weekly(), active: true };
    const existing = [
      occ({ date: '2025-03-03', status: 'FEITO' }),
      occ({ date: '2025-03-10', status: 'CANCELADO' }),
      occ({ date: '2025-03-19', originalDate: '2025-03-17', modifiedManually: true }),
    ];
    const plan = planRegeneration(rule, existing, '2025-03-01', '2025-03-31', []);
    expect(plan.deleteIds).toEqual([]);
    expect(plan.createDates).toEqual(['2025-03-24', '2025-03-31']);
  });
});

describe('regeneração após editar a regra', () => {
  const today = '2025-03-12';
  const horizon = '2025-04-09';

  const existing: ExistingOccurrence[] = [
    occ({ date: '2025-03-03', status: 'FEITO', paymentStatus: 'PAGO' }), // passada
    occ({ date: '2025-03-10' }), // passada, ainda agendada
    occ({ date: '2025-03-17' }), // futura, regenerável
    occ({ date: '2025-03-25', originalDate: '2025-03-24', modifiedManually: true }), // reagendada
    occ({ date: '2025-03-31', status: 'CANCELADO' }), // cancelada
    occ({ date: '2025-04-07' }), // futura, regenerável
  ];

  it('só apaga futuras AGENDADAS e não modificadas', () => {
    const removable = existing.filter((o) => isRegenerable(o, today)).map((o) => o.date);
    expect(removable).toEqual(['2025-03-17', '2025-04-07']);
  });

  it('não regenera pagas mesmo se futuras', () => {
    expect(isRegenerable(occ({ date: '2025-03-20', paymentStatus: 'PAGO' }), today)).toBe(false);
  });

  it('mudar o dia da semana recria só o que pode', () => {
    const rule = { ...weekly({ weekday: WED }), active: true };
    const plan = planRegeneration(rule, existing, today, horizon, []);
    expect(plan.deleteIds.sort()).toEqual(['id-2025-03-17', 'id-2025-04-07']);
    expect(plan.createDates).toEqual(['2025-03-12', '2025-03-19', '2025-03-26', '2025-04-02', '2025-04-09']);
  });

  it('mudar só o valor recria as mesmas datas, preservando as ocupadas', () => {
    const rule = { ...weekly(), active: true };
    const plan = planRegeneration(rule, existing, today, horizon, []);
    // 24/03 (reagendada) e 31/03 (cancelada) continuam como estão
    expect(plan.createDates).toEqual(['2025-03-17', '2025-04-07']);
  });

  it('desativar a regra só apaga as regeneráveis', () => {
    const rule = { ...weekly(), active: false };
    const plan = planRegeneration(rule, existing, today, horizon, []);
    expect(plan.deleteIds.sort()).toEqual(['id-2025-03-17', 'id-2025-04-07']);
    expect(plan.createDates).toEqual([]);
  });

  it('respeita folgas na regeneração', () => {
    const rule = { ...weekly(), active: true };
    const plan = planRegeneration(rule, existing, today, horizon, [
      { startDate: '2025-04-01', endDate: '2025-04-10' },
    ]);
    expect(plan.createDates).toEqual(['2025-03-17']);
    expect(plan.skipped).toEqual(['2025-04-07']);
  });
});
