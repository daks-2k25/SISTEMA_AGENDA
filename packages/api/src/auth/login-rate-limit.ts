import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Rate limit simples em memória para o login (por IP).
 * Em serverless cada instância tem sua própria memória — suficiente para frear força bruta
 * num sistema de um único usuário.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

const attempts = new Map<string, { count: number; resetAt: number }>();

export function assertLoginAllowed(ip: string): void {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS) {
    const minutes = Math.ceil((entry.resetAt - now) / 60000);
    throw new HttpException(
      `Muitas tentativas. Tente de novo em ${minutes} minuto${minutes > 1 ? 's' : ''}.`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export function registerLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (attempts.size > 5000) {
    for (const [key, value] of attempts) if (value.resetAt <= now) attempts.delete(key);
  }
}

export function clearLoginFailures(ip: string): void {
  attempts.delete(ip);
}
