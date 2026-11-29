import type { AppointmentDTO, HolidayDTO, TimeOffDTO } from '@app/shared';
import { fromDbDate } from '../common/dates.js';
import { isDateInRanges } from '../scheduling/recurrence.js';

export const appointmentInclude = {
  client: { select: { id: true, name: true, phone: true, address: true, notes: true } },
  extras: { orderBy: { description: 'asc' as const } },
};

export type AppointmentRow = {
  id: string;
  clientId: string;
  ruleId: string | null;
  date: Date;
  startTime: string;
  originalDate: Date | null;
  status: AppointmentDTO['status'];
  modifiedManually: boolean;
  priceCents: number;
  paymentStatus: AppointmentDTO['paymentStatus'];
  paymentMethod: AppointmentDTO['paymentMethod'];
  paidAt: Date | null;
  notes: string | null;
  client: AppointmentDTO['client'];
  extras: Array<{ id: string; description: string; priceCents: number }>;
};

export function appointmentTotal(a: { priceCents: number; extras: Array<{ priceCents: number }> }): number {
  return a.priceCents + a.extras.reduce((acc, e) => acc + e.priceCents, 0);
}

export function toAppointmentDTO(
  a: AppointmentRow,
  holidays: Map<string, HolidayDTO> = new Map(),
  timeOffs: TimeOffDTO[] = [],
): AppointmentDTO {
  const date = fromDbDate(a.date);
  return {
    id: a.id,
    clientId: a.clientId,
    client: a.client,
    ruleId: a.ruleId,
    date,
    startTime: a.startTime,
    originalDate: fromDbDate(a.originalDate),
    status: a.status,
    modifiedManually: a.modifiedManually,
    priceCents: a.priceCents,
    extras: a.extras.map((e) => ({ id: e.id, description: e.description, priceCents: e.priceCents })),
    totalCents: appointmentTotal(a),
    paymentStatus: a.paymentStatus,
    paymentMethod: a.paymentMethod,
    paidAt: fromDbDate(a.paidAt),
    notes: a.notes,
    holiday: holidays.get(date) ?? null,
    inTimeOff: isDateInRanges(date, timeOffs),
  };
}
