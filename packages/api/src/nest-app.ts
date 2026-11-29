import 'reflect-metadata';
import { ValidationPipe, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';

/**
 * Cria a app Nest UMA vez por instância (cache em globalThis).
 * - Em produção (Vercel), funções "quentes" reaproveitam a app: só o cold start paga o custo do bootstrap.
 * - Em dev, quando o Next recarrega este módulo (após o tsc --watch recompilar) ou o .env muda,
 *   a app antiga é descartada e uma nova é criada com o código/variáveis atualizados.
 */
const MODULE_INSTANCE = Math.random().toString(36).slice(2);

type Cache = { instance: string; promise: Promise<NestFastifyApplication> };
const g = globalThis as unknown as { __nestApp?: Cache; __nestBootedAt?: string };

async function createApp(): Promise<NestFastifyApplication> {
  const started = Date.now();
  const logger: LogLevel[] = process.env.NEST_DEBUG ? ['error', 'warn', 'log', 'debug'] : ['error', 'warn'];

  const adapter = new FastifyAdapter({ trustProxy: true, bodyLimit: 1024 * 1024 });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    logger,
    abortOnError: false,
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: false,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  g.__nestBootedAt = new Date().toISOString();
  console.log(`[api] App Nest pronta em ${Date.now() - started}ms (cold start)`);
  return app;
}

/** Em dev, a app também é recriada quando o .env muda (o Next recarrega o .env sozinho). */
function envFingerprint() {
  return Object.keys(process.env)
    .filter((k) => /^(DATABASE_URL|DIRECT_URL|JWT_SECRET|ADMIN_|CALENDAR_|VAPID_|CRON_|SHORTCUTS_)/.test(k))
    .sort()
    .map((k) => `${k}=${process.env[k]}`)
    .join('\n');
}

export function getNestApp(): Promise<NestFastifyApplication> {
  const cached = g.__nestApp;
  const isProd = process.env.NODE_ENV === 'production';
  const instance = isProd ? MODULE_INSTANCE : `${MODULE_INSTANCE}|${envFingerprint()}`;
  if (cached && (isProd || cached.instance === instance)) return cached.promise;

  if (cached) {
    // Dev: código ou .env novo -> fecha a app antiga.
    cached.promise.then((old) => old.close()).catch(() => undefined);
  }
  const promise = createApp().catch((err) => {
    // Não guarda uma falha no cache: a próxima requisição tenta de novo.
    if (g.__nestApp?.promise === promise) g.__nestApp = undefined;
    throw err;
  });
  g.__nestApp = { instance, promise };
  return promise;
}
