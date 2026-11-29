// Checa se algum pacote CommonJS carregado pela API dá require() numa dependência só-ESM.
// A Vercel roda o Node com require(esm) DESLIGADO: isso derruba a API (ERR_REQUIRE_ESM).
// Uso: pnpm check:esm   (rode depois de atualizar dependências; sai com erro se achar problema)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// Pacotes que o Next deixa "externos" (carregados pelo Node em runtime) — ver next.config.ts.
const roots = [
  '@nestjs/common',
  '@nestjs/core',
  '@nestjs/config',
  '@nestjs/jwt',
  '@nestjs/platform-fastify',
  'fastify',
  '@prisma/client',
  '@prisma/adapter-pg',
  'pg',
  'pdfkit',
  'web-push',
  'ical-generator',
  'bcryptjs',
  'class-validator',
  'class-transformer',
  'reflect-metadata',
  'rxjs',
  'zod',
];

function findPkg(name, fromDir) {
  let dir = fromDir;
  for (;;) {
    const p = path.join(dir, 'node_modules', name, 'package.json');
    if (fs.existsSync(p)) return p;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

/** Só-ESM: "type":"module" e nenhuma entrada para require/CommonJS. */
function isEsmOnly(pkg) {
  if (pkg.type !== 'module') return false;
  if (!pkg.exports) return true;
  const s = JSON.stringify(pkg.exports);
  return !s.includes('"require"') && !s.includes('.cjs');
}

const seen = new Set();
const problems = [];

function visit(pkgJsonPath) {
  if (!pkgJsonPath || seen.has(pkgJsonPath)) return;
  seen.add(pkgJsonPath);
  const pkg = readJson(pkgJsonPath);
  const dir = path.dirname(pkgJsonPath);
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.optionalDependencies ?? {}) };
  for (const name of Object.keys(deps)) {
    const depPath = findPkg(name, dir);
    if (!depPath) continue;
    const dep = readJson(depPath);
    if (pkg.type !== 'module' && isEsmOnly(dep)) {
      problems.push(`${pkg.name}@${pkg.version} (CommonJS) -> ${dep.name}@${dep.version} (só ESM)  [pede ${deps[name]}]`);
    }
    visit(depPath);
  }
}

for (const r of roots) visit(findPkg(r, path.join(root, 'packages/api')));

console.log(`${seen.size} pacotes no grafo de runtime da API`);
if (problems.length) {
  console.log('✖ Pacotes que quebram na Vercel (fixe uma versão anterior em pnpm-workspace.yaml › overrides):');
  console.log(problems.map((p) => `  - ${p}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log('✔ nenhum problema');
}
