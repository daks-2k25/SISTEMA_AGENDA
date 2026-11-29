import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

// As envs ficam num único lugar: apps/web/.env
const here = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(here, '../../apps/web/.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrações usam a conexão direta (sem pooler). `prisma generate` não precisa de URL.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || 'postgresql://localhost:5432/placeholder',
  },
});
