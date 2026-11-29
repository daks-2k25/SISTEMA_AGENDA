import type { ClientDTO, RuleDTO } from '@app/shared';
import { fromDbDate } from '../common/dates.js';

export type RuleRow = {
  id: string;
  clientId: string;
  weekday: number;
  intervalWeeks: number;
  anchorDate: Date;
  startTime: string;
  priceCents: number;
  startDate: Date;
  endDate: Date | null;
  active: boolean;
  extras: Array<{ id: string; description: string; priceCents: number }>;
};

export type ClientRow = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  active: boolean;
  rules: RuleRow[];
};

export const clientInclude = {
  rules: {
    include: { extras: { orderBy: { description: 'asc' as const } } },
    orderBy: [{ weekday: 'asc' as const }, { startTime: 'asc' as const }],
  },
};

export function toRuleDTO(r: RuleRow): RuleDTO {
  return {
    id: r.id,
    clientId: r.clientId,
    weekday: r.weekday,
    intervalWeeks: r.intervalWeeks,
    anchorDate: fromDbDate(r.anchorDate),
    startTime: r.startTime,
    priceCents: r.priceCents,
    startDate: fromDbDate(r.startDate),
    endDate: fromDbDate(r.endDate),
    active: r.active,
    extras: r.extras.map((e) => ({ id: e.id, description: e.description, priceCents: e.priceCents })),
  };
}

export function toClientDTO(c: ClientRow): ClientDTO {
  const rules = c.rules.map(toRuleDTO);
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    address: c.address,
    notes: c.notes,
    active: c.active,
    incomplete: rules.some((r) => r.active && r.priceCents <= 0),
    rules,
  };
}
