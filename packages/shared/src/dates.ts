import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatInTimeZone } from 'date-fns-tz';

export const TIMEZONE = 'America/Sao_Paulo';

/** Datas da aplicação são strings "yyyy-MM-dd" (sempre no fuso de São Paulo). */
export type ISODate = string;

export const WEEKDAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string' || !ISO_RE.test(value)) return false;
  return toISODate(parseISODate(value)) === value;
}

/** "2025-03-10" -> Date em 2025-03-10T00:00:00.000Z (meia-noite UTC, sem efeito de fuso). */
export function parseISODate(value: ISODate): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Date (meia-noite UTC) -> "yyyy-MM-dd". */
export function toISODate(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

/** Hoje em São Paulo. */
export function todayISO(now: Date = new Date()): ISODate {
  return formatInTimeZone(now, TIMEZONE, 'yyyy-MM-dd');
}

/** Hora atual "HH:mm" em São Paulo. */
export function nowTimeHHmm(now: Date = new Date()): string {
  return formatInTimeZone(now, TIMEZONE, 'HH:mm');
}

export function addDaysISO(value: ISODate, days: number): ISODate {
  const d = parseISODate(value);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

export function addMonthsISO(value: ISODate, months: number): ISODate {
  const [y, m, day] = value.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(day, last));
  return toISODate(first);
}

/** Diferença em dias (a - b). */
export function diffDaysISO(a: ISODate, b: ISODate): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);
}

/** 0 = domingo … 6 = sábado */
export function weekdayISO(value: ISODate): number {
  return parseISODate(value).getUTCDay();
}

/** Início da semana (segunda-feira). */
export function startOfWeekISO(value: ISODate): ISODate {
  const wd = weekdayISO(value);
  return addDaysISO(value, wd === 0 ? -6 : 1 - wd);
}

export function endOfWeekISO(value: ISODate): ISODate {
  return addDaysISO(startOfWeekISO(value), 6);
}

export function startOfMonthISO(value: ISODate): ISODate {
  return `${value.slice(0, 7)}-01`;
}

export function endOfMonthISO(value: ISODate): ISODate {
  const [y, m] = value.split('-').map(Number);
  return toISODate(new Date(Date.UTC(y, m, 0)));
}

/** Próxima data (incluindo a própria) que cai no dia da semana informado. */
export function nextWeekdayOnOrAfter(value: ISODate, weekday: number): ISODate {
  return addDaysISO(value, (weekday - weekdayISO(value) + 7) % 7);
}

export function eachDayISO(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDaysISO(d, 1)) out.push(d);
  return out;
}

function localDate(value: ISODate): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** "sexta-feira, 28 de novembro" */
export function formatLongDate(value: ISODate): string {
  return format(localDate(value), "EEEE, d 'de' MMMM", { locale: ptBR });
}

/** "28/11" */
export function formatShortDate(value: ISODate): string {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}`;
}

/** "28/11/2025" */
export function formatDateBR(value: ISODate): string {
  return `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`;
}

/** "novembro de 2025" */
export function formatMonthYear(value: ISODate): string {
  return `${MONTH_NAMES[Number(value.slice(5, 7)) - 1]} de ${value.slice(0, 4)}`;
}

/** "08:00" -> "8h"; "14:30" -> "14h30" */
export function formatTimeSpeech(time: string): string {
  const [h, m] = time.split(':');
  const hour = String(Number(h));
  return m === '00' ? `${hour}h` : `${hour}h${m}`;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/**
 * Data + "HH:mm" no fuso de São Paulo -> instante UTC.
 * America/Sao_Paulo não tem horário de verão desde 2019 (UTC-3 fixo).
 */
export function zonedDateTimeToUtc(date: ISODate, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh + 3, mm));
}
