import { Injectable } from '@nestjs/common';
import {
  addDaysISO,
  endOfMonthISO,
  endOfWeekISO,
  formatBRLShort,
  formatTimeSpeech,
  startOfMonthISO,
  startOfWeekISO,
  todayISO,
  type ISODate,
} from '@app/shared';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { FinanceService } from '../finance/finance.service.js';

/** "A", "A e B", "A, B e C" */
export function joinPt(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

/** Textos em português, prontos para notificação e para a Siri falar. */
@Injectable()
export class MessagesService {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly finance: FinanceService,
  ) {}

  async dayInfo(date: ISODate) {
    const agenda = await this.appointments.list(date, date);
    const items = agenda.appointments.filter((a) => a.status !== 'CANCELADO');
    const holiday = agenda.holidays.find((h) => h.date === date) ?? null;
    const timeOff = agenda.timeOffs.find((t) => date >= t.startDate && date <= t.endDate) ?? null;
    return { items, holiday, timeOff };
  }

  /** "Amanhã você tem Emily às 8h e Charlote às 14h." */
  async agendaSpeech(which: 'hoje' | 'amanha'): Promise<string> {
    const today = todayISO();
    const date = which === 'amanha' ? addDaysISO(today, 1) : today;
    const label = which === 'amanha' ? 'Amanhã' : 'Hoje';
    const { items, holiday, timeOff } = await this.dayInfo(date);
    const holidayText = holiday ? ` É feriado: ${holiday.name}.` : '';
    if (!items.length) {
      return `${label} você está de folga.${holidayText}`.trim();
    }
    const list = joinPt(items.map((a) => `${a.client.name} às ${formatTimeSpeech(a.startTime)}`));
    const timeOffText = timeOff ? ' Atenção: esse dia está marcado como folga.' : '';
    return `${label} você tem ${list}.${holidayText}${timeOffText}`;
  }

  /** "Este mês você recebeu R$ 1.200, gastou R$ 180 e ficou com R$ 1.020. Ainda tem R$ 150 a receber." */
  async summarySpeech(periodo: 'semana' | 'mes'): Promise<string> {
    const today = todayISO();
    const from = periodo === 'semana' ? startOfWeekISO(today) : startOfMonthISO(today);
    const to = periodo === 'semana' ? endOfWeekISO(today) : endOfMonthISO(today);
    const s = await this.finance.summary(from, to);
    const label = periodo === 'semana' ? 'Esta semana' : 'Este mês';
    const profit =
      s.profitCents >= 0
        ? `ficou com ${formatBRLShort(s.profitCents)}`
        : `ficou no negativo em ${formatBRLShort(-s.profitCents)}`;
    let text = `${label} você recebeu ${formatBRLShort(s.receivedCents)}, gastou ${formatBRLShort(s.expensesCents)} e ${profit}.`;
    const pending = await this.appointments.pending();
    text +=
      pending.totalCents > 0
        ? ` Ainda tem ${formatBRLShort(pending.totalCents)} a receber.`
        : ' Não tem nada para receber.';
    return text;
  }

  /** Lembrete da noite: "Amanhã: Caryn às 8h" / "Amanhã você está de folga". */
  async tomorrowReminder(): Promise<{ title: string; body: string }> {
    const tomorrow = addDaysISO(todayISO(), 1);
    const { items, holiday } = await this.dayInfo(tomorrow);
    const holidayText = holiday ? ` (feriado: ${holiday.name})` : '';
    if (!items.length) return { title: 'Agenda de amanhã', body: `Amanhã você está de folga${holidayText}.` };
    const list = joinPt(items.map((a) => `${a.client.name} às ${formatTimeSpeech(a.startTime)}`));
    const warning = holiday ? ` Atenção: amanhã é feriado (${holiday.name}).` : '';
    return { title: 'Agenda de amanhã', body: `Amanhã: ${list}.${warning}` };
  }
}
