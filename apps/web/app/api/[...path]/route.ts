/**
 * Ponte Next.js -> NestJS.
 * Toda requisição /api/* é repassada para a app Nest (Fastify) via `fastify.inject`,
 * no mesmo processo e no mesmo domínio (sem CORS, sem rewrites).
 */
import { getNestApp } from '@app/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

type InjectMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';

// Headers que não fazem sentido repassar (são do transporte HTTP, não da mensagem).
const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-connection',
  'content-length',
]);

async function handler(request: Request): Promise<Response> {
  try {
    const app = await getNestApp();
    const fastify = app.getHttpAdapter().getInstance();
    const url = new URL(request.url);

    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      if (!HOP_BY_HOP.has(key)) headers[key] = value;
    });

    let payload: Buffer | undefined;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const buf = Buffer.from(await request.arrayBuffer());
      if (buf.length > 0) payload = buf;
      // Body vazio com content-type JSON faz o Fastify recusar a requisição.
      else delete headers['content-type'];
    }

    const res = await fastify.inject({
      method: request.method as InjectMethod,
      url: url.pathname + url.search,
      headers,
      payload,
    });

    const outHeaders = new Headers();
    for (const [key, value] of Object.entries(res.headers)) {
      if (value === undefined || HOP_BY_HOP.has(key.toLowerCase())) continue;
      if (Array.isArray(value)) value.forEach((v) => outHeaders.append(key, String(v)));
      else outHeaders.set(key, String(value));
    }

    const noBody = res.statusCode === 204 || res.statusCode === 304 || request.method === 'HEAD';
    // rawPayload preserva bytes binários (PDF) sem conversão para texto.
    return new Response(noBody ? null : new Uint8Array(res.rawPayload), {
      status: res.statusCode,
      headers: outHeaders,
    });
  } catch (err) {
    console.error('[api] erro na ponte Next -> Nest', err);
    return Response.json(
      { statusCode: 500, message: 'O servidor teve um problema. Tente de novo em instantes.' },
      { status: 500 },
    );
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
export const HEAD = handler;
