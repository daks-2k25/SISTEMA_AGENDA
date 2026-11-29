/**
 * Dados de DEMONSTRAÇÃO para ver o app "cheio": clientes completos, ~3 meses de atendimentos
 * passados (pagos, pendentes, um cancelado, avulsos), gastos e uma folga futura.
 *
 * ⚠️ APAGA clientes, atendimentos, gastos e folgas antes de inserir.
 * Por segurança só roda em banco local (localhost/127.0.0.1), a não ser com --force.
 *
 * Uso: pnpm db:seed-demo
 */
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import { addDaysISO, nextWeekdayOnOrAfter, parseISODate, todayISO, type ISODate } from '@app/shared';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { computeOccurrenceDates } from '../src/scheduling/recurrence.js';

const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(here, '../../../apps/web/.env'), quiet: true });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error('Defina DATABASE_URL em apps/web/.env');
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(connectionString) && !process.argv.includes('--force')) {
  console.error('Recusado: o banco não é local. Este script APAGA dados. Use --force se tiver certeza.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Pseudo-aleatório determinístico (os dados saem iguais a cada execução no mesmo dia).
let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T>(arr: T[]) => arr[Math.floor(rand() * arr.length)]!;

const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5;

type DemoRule = {
  weekday: number;
  intervalWeeks?: number;
  time: string;
  price: number;
  extras?: Array<{ description: string; priceCents: number }>;
};
type DemoClient = { name: string; phone: string; address: string; notes?: string; rules: DemoRule[] };

const CLIENTS: DemoClient[] = [
  {
    name: 'Caryn',
    phone: '11987654321',
    address: 'Rua das Acácias, 120 - Vila Mariana, São Paulo - SP',
    notes: 'Chave com o porteiro. Não usar cloro no banheiro.',
    rules: [{ weekday: MON, time: '08:00', price: 20000 }],
  },
  {
    name: 'Emily',
    phone: '11976543210',
    address: 'Av. Paulista, 900, ap 52 - Bela Vista, São Paulo - SP',
    notes: 'Tem um cachorro (Thor), deixar a porta da área fechada.',
    rules: [
      { weekday: TUE, time: '08:30', price: 18000, extras: [{ description: 'Marmita', priceCents: 2500 }] },
      { weekday: THU, time: '08:30', price: 18000 },
    ],
  },
  {
    name: 'Tila',
    phone: '11965432109',
    address: 'Rua Harmonia, 45 - Vila Madalena, São Paulo - SP',
    rules: [{ weekday: WED, time: '08:00', price: 17000 }],
  },
  {
    name: 'Katie',
    phone: '11954321098',
    address: 'Rua Augusta, 2100, casa 3 - Jardins, São Paulo - SP',
    notes: 'Quinzenal. Passar roupa quando pedir (cobrar à parte).',
    rules: [{ weekday: WED, intervalWeeks: 2, time: '13:30', price: 22000 }],
  },
  {
    name: 'Charlote',
    phone: '11943210987',
    address: 'Rua Pamplona, 300 - Jardim Paulista, São Paulo - SP',
    rules: [{ weekday: THU, time: '14:00', price: 19000 }],
  },
  {
    name: 'Dona Lúcia',
    phone: '11932109876',
    address: 'Rua Vergueiro, 1500 - Paraíso, São Paulo - SP',
    notes: 'Só chama de vez em quando (faxina pesada).',
    rules: [],
  },
];

const today = todayISO();
const PAST_DAYS = 90;
const from = addDaysISO(today, -PAST_DAYS);
const yesterday = addDaysISO(today, -1);
const db = (d: ISODate) => parseISODate(d);
const methods = ['PIX', 'PIX', 'PIX', 'PIX', 'DINHEIRO', 'TRANSFERENCIA'] as const;

async function wipe() {
  await prisma.appointmentExtra.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.ruleExtra.deleteMany();
  await prisma.scheduleRule.deleteMany();
  await prisma.client.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.timeOff.deleteMany();
  await prisma.appState.deleteMany({ where: { key: 'generatedUntil' } });
}

/** Decide o estado de um atendimento passado conforme a idade dele. */
function pastState(date: ISODate) {
  const age = Math.round((db(today).getTime() - db(date).getTime()) / 86_400_000);
  const r = rand();
  if (r < 0.04) return { status: 'CANCELADO' as const, paymentStatus: 'PENDENTE' as const };
  // Recentes: algumas ainda sem pagar; antigas: quase tudo pago.
  const unpaidChance = age <= 7 ? 0.5 : age <= 21 ? 0.2 : 0.03;
  if (r < 0.04 + unpaidChance) return { status: 'FEITO' as const, paymentStatus: 'PENDENTE' as const };
  const delay = rand() < 0.7 ? 0 : Math.floor(rand() * 4) + 1;
  const paidAt = addDaysISO(date, Math.min(delay, Math.max(0, age - 1)));
  return { status: 'FEITO' as const, paymentStatus: 'PAGO' as const, paidAt, method: pick([...methods]) };
}

async function main() {
  await wipe();
  let appts = 0;

  for (const c of CLIENTS) {
    const client = await prisma.client.create({
      data: { name: c.name, phone: c.phone, address: c.address, notes: c.notes ?? null },
    });

    for (const r of c.rules) {
      const anchor = nextWeekdayOnOrAfter(from, r.weekday);
      const rule = await prisma.scheduleRule.create({
        data: {
          clientId: client.id,
          weekday: r.weekday,
          intervalWeeks: r.intervalWeeks ?? 1,
          anchorDate: db(anchor),
          startDate: db(from),
          startTime: r.time,
          priceCents: r.price,
          extras: { create: r.extras ?? [] },
        },
      });

      const dates = computeOccurrenceDates(
        { weekday: r.weekday, intervalWeeks: r.intervalWeeks ?? 1, anchorDate: anchor, startDate: from, endDate: null },
        from,
        yesterday,
      );
      for (const date of dates) {
        const s = pastState(date);
        // De vez em quando foi remarcada para o dia seguinte.
        const moved = s.status === 'FEITO' && rand() < 0.05;
        const realDate = moved ? addDaysISO(date, 1) : date;
        if (realDate > yesterday) continue;
        await prisma.appointment.create({
          data: {
            id: randomUUID(),
            clientId: client.id,
            ruleId: rule.id,
            date: db(realDate),
            originalDate: db(date),
            startTime: r.time,
            priceCents: r.price,
            status: s.status,
            modifiedManually: moved,
            paymentStatus: s.paymentStatus,
            paymentMethod: s.method ?? null,
            paidAt: s.paidAt ? db(s.paidAt > yesterday ? yesterday : s.paidAt) : null,
            notes: moved ? 'Remarcada a pedido da cliente' : null,
            extras: { create: r.extras ?? [] },
          },
        });
        appts++;
      }
    }

    // Avulsas da Dona Lúcia (faxina pesada).
    if (c.rules.length === 0) {
      const avulsas: Array<{ offset: number; paid: boolean }> = [
        { offset: -75, paid: true },
        { offset: -40, paid: true },
        { offset: -12, paid: false },
      ];
      for (const a of avulsas) {
        const date = addDaysISO(today, a.offset);
        const d = nextWeekdayOnOrAfter(date, FRI);
        if (d > yesterday) continue;
        await prisma.appointment.create({
          data: {
            id: randomUUID(),
            clientId: client.id,
            date: db(d),
            startTime: '07:30',
            priceCents: 28000,
            status: 'FEITO',
            paymentStatus: a.paid ? 'PAGO' : 'PENDENTE',
            paymentMethod: a.paid ? 'PIX' : null,
            paidAt: a.paid ? db(d) : null,
            notes: 'Faxina pesada',
            extras: { create: [{ description: 'Limpeza de vidros', priceCents: 4000 }] },
          },
        });
        appts++;
      }
      // E uma futura, já agendada.
      await prisma.appointment.create({
        data: {
          id: randomUUID(),
          clientId: client.id,
          date: db(nextWeekdayOnOrAfter(addDaysISO(today, 3), FRI)),
          startTime: '07:30',
          priceCents: 28000,
          notes: 'Faxina pesada antes das festas',
        },
      });
      appts++;
    }
    console.log(`✔ ${c.name}`);
  }

  // Gastos: gasolina toda semana, produtos 2x/mês, almoço de vez em quando.
  const expenses: Array<{ category: 'GASOLINA' | 'PRODUTOS' | 'ALIMENTACAO' | 'TRANSPORTE' | 'OUTROS'; date: ISODate; description: string; amountCents: number }> = [];
  for (let d = nextWeekdayOnOrAfter(from, MON); d <= yesterday; d = addDaysISO(d, 7)) {
    expenses.push({ category: 'GASOLINA', date: d, description: 'Abastecer', amountCents: 9000 + Math.floor(rand() * 4000) });
    if (rand() < 0.5) {
      expenses.push({ category: 'ALIMENTACAO', date: addDaysISO(d, 2), description: 'Almoço', amountCents: 2200 + Math.floor(rand() * 1500) });
    }
  }
  for (let d = from; d <= yesterday; d = addDaysISO(d, 15)) {
    expenses.push({ category: 'PRODUTOS', date: d, description: pick(['Desinfetante e sabão', 'Panos e esponjas', 'Multiuso e luvas']), amountCents: 4500 + Math.floor(rand() * 5000) });
  }
  expenses.push({ category: 'TRANSPORTE', date: addDaysISO(today, -20), description: 'Uber (carro na oficina)', amountCents: 3800 });
  expenses.push({ category: 'OUTROS', date: addDaysISO(today, -33), description: 'Recarga do celular', amountCents: 3000 });
  await prisma.expense.createMany({ data: expenses.map((e) => ({ ...e, date: db(e.date) })) });

  // Folga futura (os atendimentos desses dias não serão gerados).
  const offStart = nextWeekdayOnOrAfter(addDaysISO(today, 28), MON);
  await prisma.timeOff.create({
    data: { startDate: db(offStart), endDate: db(addDaysISO(offStart, 4)), reason: 'Férias de fim de ano' },
  });

  console.log(`\n${appts} atendimentos passados/avulsos, ${expenses.length} gastos e 1 folga criados.`);
  console.log('Os atendimentos futuros das regras são gerados ao abrir a agenda.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
