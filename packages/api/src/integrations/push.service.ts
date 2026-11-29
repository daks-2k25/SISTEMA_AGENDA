import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import type { Env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PushMessage {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private configured = false;

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {
    const publicKey = this.config.get('VAPID_PUBLIC_KEY', { infer: true });
    const privateKey = this.config.get('VAPID_PRIVATE_KEY', { infer: true });
    const subject = normalizeSubject(this.config.get('VAPID_SUBJECT', { infer: true }));
    if (publicKey && privateKey) {
      // Config errada de lembretes NUNCA pode derrubar o app (login, agenda...): só desliga o push.
      try {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        this.configured = true;
      } catch (err) {
        this.logger.error(`Lembretes desativados: VAPID inválido (${(err as Error).message})`);
      }
    }
  }

  get isConfigured() {
    return this.configured;
  }

  get publicKey(): string | null {
    return this.config.get('VAPID_PUBLIC_KEY', { infer: true }) ?? null;
  }

  async subscribe(sub: { endpoint: string; p256dh: string; auth: string; userAgent?: string | null }) {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: sub.endpoint },
      create: { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, userAgent: sub.userAgent ?? null },
      update: { p256dh: sub.p256dh, auth: sub.auth, userAgent: sub.userAgent ?? null },
    });
  }

  async unsubscribe(endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { endpoint } });
  }

  async count() {
    return this.prisma.pushSubscription.count();
  }

  /** Envia para todos os aparelhos inscritos; remove inscrições expiradas (404/410). */
  async sendToAll(message: PushMessage): Promise<{ sent: number; removed: number; failed: number }> {
    if (!this.configured) throw new ServiceUnavailableException('Lembretes não configurados (faltam as chaves VAPID).');
    const subs = await this.prisma.pushSubscription.findMany();
    const payload = JSON.stringify({ url: '/', ...message });
    let sent = 0;
    let removed = 0;
    let failed = 0;
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            payload,
            { TTL: 60 * 60 * 12, urgency: 'normal' },
          );
          sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await this.prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
            removed++;
          } else {
            failed++;
            this.logger.warn(`Falha ao enviar push (${status ?? 'sem status'}): ${(err as Error).message}`);
          }
        }
      }),
    );
    return { sent, removed, failed };
  }
}

/** Aceita "email@x.com" (vira "mailto:email@x.com"), "mailto:..." ou "https://...". */
export function normalizeSubject(value: string | undefined | null): string {
  const v = (value ?? '').trim();
  if (!v) return 'mailto:admin@example.com';
  if (/^(mailto:|https:\/\/)/i.test(v)) return v;
  if (/^[^@\s]+@[^@\s]+$/.test(v)) return `mailto:${v}`;
  return v;
}
