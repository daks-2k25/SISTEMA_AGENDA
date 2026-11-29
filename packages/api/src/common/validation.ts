import { Matches } from 'class-validator';

export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const IsISODateString = () => Matches(ISO_DATE_REGEX, { message: '$property precisa ser yyyy-MM-dd' });
export const IsTimeString = () => Matches(TIME_REGEX, { message: '$property precisa ser HH:mm' });
