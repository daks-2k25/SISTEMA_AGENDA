// Banco Postgres LOCAL para desenvolvimento, sem instalar nada (PGlite = Postgres em WebAssembly).
// Uso: pnpm db:local   (deixe rodando num terminal)
// Depois, em apps/web/.env:
//   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
//   DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
// Em produção use o Neon (veja o README).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '../../../.pglite');
const port = Number(process.env.PGLITE_PORT || 5433);

const db = await PGlite.create(dataDir);
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 20 });
await server.start();

console.log(`\nPostgres local (PGlite) rodando em 127.0.0.1:${port}`);
console.log(`Dados em: ${dataDir}`);
console.log(`DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable\n`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
