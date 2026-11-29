import { BadRequestException } from '@nestjs/common';
import { isISODate, type ISODate } from '@app/shared';
import type { FastifyRequest } from 'fastify';

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}

export function serializeCookie(
  name: string,
  value: string,
  opts: { maxAge: number; secure: boolean; httpOnly?: boolean },
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${opts.maxAge}`, 'SameSite=Lax'];
  if (opts.httpOnly !== false) parts.push('HttpOnly');
  if (opts.secure) parts.push('Secure');
  if (opts.maxAge <= 0) parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  return parts.join('; ');
}

/** URL pública (https://dominio) da requisição original, considerando o proxy da Vercel. */
export function publicOrigin(req: FastifyRequest): string {
  const h = req.headers;
  const host = (h['x-forwarded-host'] as string) || (h.host as string) || 'localhost:3000';
  const proto =
    (h['x-forwarded-proto'] as string)?.split(',')[0] ||
    (host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https');
  return `${proto}://${host.split(',')[0].trim()}`;
}

export function requireISODate(value: unknown, field: string): ISODate {
  if (!isISODate(value)) throw new BadRequestException(`${field} precisa estar no formato yyyy-MM-dd`);
  return value;
}

export function optionalISODate(value: unknown, field: string): ISODate | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return requireISODate(value, field);
}
