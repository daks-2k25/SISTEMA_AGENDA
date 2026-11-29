/**
 * Seed com a agenda atual dela. Idempotente: se já houver clientes, não faz nada.
 * Valores = 0 e horário = 08:00 → ela completa no app (aparece o aviso "complete os dados").
 *
 * Uso: pnpm db:seed
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { nextWeekdayOnOrAfter, parseISODate, todayISO } from '@app/shared';
import { PrismaClient } from '../src/generated/prisma/client.js';

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(here, '../../../apps/web/.env'), quiet: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error('Defina DATABASE_URL em apps/web/.env');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const MON = 1;
const TUE = 2;
const WED = 3;
const THU = 4;

type SeedRule = { weekday: number; intervalWeeks?: number; extras?: Array<{ description: string; priceCents: number }> };
const AGENDA: Array<{ name: string; rules: SeedRule[] }> = [
  { name: 'Caryn', rules: [{ weekday: MON }] },
  { name: 'Emily', rules: [{ weekday: TUE, extras: [{ description: 'Marmita', priceCents: 0 }] }, { weekday: THU }] },
  { name: 'Tila', rules: [{ weekday: WED }] },
  { name: 'Katie', rules: [{ weekday: WED, intervalWeeks: 2 }] },
  { name: 'Charlote', rules: [{ weekday: THU }] },
];

async function main() {
  const existing = await prisma.client.count();
  if (existing > 0) {
    console.log(`Seed ignorado: já existem ${existing} clientes.`);
    return;
  }
  const today = todayISO();
  for (const c of AGENDA) {
    await prisma.client.create({
      data: {
        name: c.name,
        notes: null,
        rules: {
          create: c.rules.map((r) => ({
            weekday: r.weekday,
            intervalWeeks: r.intervalWeeks ?? 1,
            // Para a Katie (quinzenal) a âncora é a próxima quarta; ela pode ajustar no app.
            anchorDate: parseISODate(nextWeekdayOnOrAfter(today, r.weekday)),
            startDate: parseISODate(today),
            startTime: '08:00',
            priceCents: 0,
            extras: { create: r.extras ?? [] },
          })),
        },
      },
    });
    console.log(`✔ ${c.name}`);
  }
  console.log('Seed concluído. Os atendimentos serão gerados ao abrir a agenda.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
