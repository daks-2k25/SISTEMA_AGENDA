export const SESSION_COOKIE = 'session';
/** 90 dias */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

export interface SessionPayload {
  sub: 'admin';
  email: string;
}
