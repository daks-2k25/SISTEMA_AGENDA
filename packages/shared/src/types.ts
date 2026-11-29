import type { AppointmentStatus, ExpenseCategory, PaymentMethod, PaymentStatus } from './enums.js';
import type { ISODate } from './dates.js';

export interface ExtraDTO {
  id?: string;
  description: string;
  priceCents: number;
}

export interface RuleDTO {
  id: string;
  clientId: string;
  weekday: number;
  intervalWeeks: number;
  anchorDate: ISODate;
  startTime: string;
  priceCents: number;
  startDate: ISODate;
  endDate: ISODate | null;
  active: boolean;
  extras: ExtraDTO[];
}

export interface ClientDTO {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  active: boolean;
  /** true quando alguma regra ativa ainda está com valor 0 */
  incomplete: boolean;
  rules: RuleDTO[];
}

export interface HolidayDTO {
  date: ISODate;
  name: string;
  type: string;
}

export interface TimeOffDTO {
  id: string;
  startDate: ISODate;
  endDate: ISODate;
  reason: string | null;
}

export interface AppointmentClientDTO {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
}

export interface AppointmentDTO {
  id: string;
  clientId: string;
  client: AppointmentClientDTO;
  ruleId: string | null;
  date: ISODate;
  startTime: string;
  originalDate: ISODate | null;
  status: AppointmentStatus;
  modifiedManually: boolean;
  priceCents: number;
  extras: ExtraDTO[];
  totalCents: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  paidAt: ISODate | null;
  notes: string | null;
  holiday: HolidayDTO | null;
  inTimeOff: boolean;
}

export interface AgendaResponse {
  from: ISODate;
  to: ISODate;
  appointments: AppointmentDTO[];
  holidays: HolidayDTO[];
  timeOffs: TimeOffDTO[];
}

export interface PendingGroup {
  client: { id: string; name: string; phone: string | null };
  totalCents: number;
  appointments: AppointmentDTO[];
}

export interface PendingResponse {
  totalCents: number;
  groups: PendingGroup[];
}

export interface ExpenseDTO {
  id: string;
  category: ExpenseCategory;
  date: ISODate;
  description: string | null;
  amountCents: number;
}

export interface FinanceSeriesPoint {
  label: string;
  from: ISODate;
  to: ISODate;
  receivedCents: number;
  expensesCents: number;
}

export interface FinanceSummary {
  from: ISODate;
  to: ISODate;
  receivedCents: number;
  receivableCents: number;
  expectedCents: number;
  expensesCents: number;
  profitCents: number;
  expensesByCategory: Array<{ category: ExpenseCategory; totalCents: number }>;
  byClient: Array<{ clientId: string; name: string; receivedCents: number; expectedCents: number; count: number }>;
  granularity: 'week' | 'month';
  series: FinanceSeriesPoint[];
}

export interface TimeOffPreview {
  timeOff: TimeOffDTO;
  appointments: AppointmentDTO[];
}
