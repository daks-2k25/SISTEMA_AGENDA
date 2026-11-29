import { parseISODate, toISODate, type ISODate } from '@app/shared';

/** "yyyy-MM-dd" -> Date para coluna @db.Date */
export function toDbDate(value: ISODate): Date {
  return parseISODate(value);
}

/** Date de coluna @db.Date -> "yyyy-MM-dd" */
export function fromDbDate(value: Date): ISODate;
export function fromDbDate(value: Date | null | undefined): ISODate | null;
export function fromDbDate(value: Date | null | undefined): ISODate | null {
  return value ? toISODate(value) : null;
}

export function maxISO(a: ISODate, b: ISODate): ISODate {
  return a > b ? a : b;
}

export function minISO(a: ISODate, b: ISODate): ISODate {
  return a < b ? a : b;
}
