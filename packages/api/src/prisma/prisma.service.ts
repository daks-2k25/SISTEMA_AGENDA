import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Token de injeção do Prisma. A instância real é um singleton guardado em globalThis,
 * para que funções serverless "quentes" (e o hot reload do next dev) reutilizem a mesma
 * conexão em vez de abrir um pool novo a cada requisição.
 */
export abstract class PrismaService {}
export interface PrismaService extends PrismaClient {}

const g = globalThis as unknown as { __prisma?: PrismaClient };

export function getPrismaClient(): PrismaClient {
  if (!g.__prisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL não definida');
    const adapter = new PrismaPg({
      connectionString,
      // Poucas conexões por instância: o pooler do Neon cuida do resto.
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 15_000,
    });
    g.__prisma = new PrismaClient({ adapter });
  }
  return g.__prisma;
}
