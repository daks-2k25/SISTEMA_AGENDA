// Define a senha (e opcionalmente o e-mail) do login, gravando DIRETO em apps/web/.env.
// Evita os erros de copiar/colar o hash (barras \$, aspas, caracteres comidos pelo terminal).
//
// Uso: pnpm set-password
//   - pergunta o e-mail (Enter mantém o atual) e a senha duas vezes;
//   - grava ADMIN_EMAIL e ADMIN_PASSWORD_HASH no .env (com os "$" escapados);
//   - confere que a senha bate com o hash gravado;
//   - mostra o valor para colar na Vercel (SEM as barras).
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const envPath = process.env.ENV_FILE ?? path.resolve(here, '../../../apps/web/.env');

// Fila de linhas: funciona tanto digitando quanto com entrada colada/encadeada.
const queue = [];
const waiting = [];
function ask(rl, question) {
  process.stdout.write(question);
  return new Promise((resolve) => {
    if (queue.length) resolve(queue.shift());
    else waiting.push(resolve);
  });
}

function readEnv() {
  return fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
}

/** Troca (ou acrescenta) uma linha KEY=valor preservando o resto do arquivo. */
function setLine(text, key, value) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const re = new RegExp(`^${key}=.*$`, 'm');
  if (re.test(text)) return text.replace(re, () => `${key}=${value}`);
  return `${text.replace(/\s*$/, '')}${eol}${key}=${value}${eol}`;
}

const current = readEnv();
const currentEmail = (current.match(/^ADMIN_EMAIL=(.*)$/m)?.[1] ?? '').replace(/^["']|["']$/g, '').trim();

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on('line', (line) => {
  const value = line.replace(/\r$/, '');
  const w = waiting.shift();
  if (w) w(value);
  else queue.push(value);
});
rl.on('close', () => waiting.splice(0).forEach((w) => w('')));
const emailIn = (await ask(rl, `E-mail do login${currentEmail ? ` (Enter mantém ${currentEmail})` : ''}: `)).trim();
const email = (emailIn || currentEmail).toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('\n✖ E-mail inválido.');
  process.exit(1);
}
const p1 = await ask(rl, 'Nova senha (mínimo 6 caracteres): ');
const p2 = await ask(rl, 'Repita a senha: ');
rl.close();

if (p1.length < 6) {
  console.error('\n✖ A senha precisa ter pelo menos 6 caracteres.');
  process.exit(1);
}
if (p1 !== p2) {
  console.error('\n✖ As duas senhas são diferentes. Nada foi alterado.');
  process.exit(1);
}

const hash = await bcrypt.hash(p1, 12);
const escaped = hash.replace(/\$/g, '\\$');
let next = setLine(current, 'ADMIN_EMAIL', email);
next = setLine(next, 'ADMIN_PASSWORD_HASH', escaped);
fs.writeFileSync(envPath, next);

// Confere lendo de volta do arquivo, como o app lê (desfazendo o escape do \$).
const saved = (readEnv().match(/^ADMIN_PASSWORD_HASH=(.*)$/m)?.[1] ?? '').replace(/\\\$/g, '$');
const ok = saved === hash && (await bcrypt.compare(p1, saved));

console.log(`\n${ok ? '✔' : '✖'} Login gravado em ${path.relative(process.cwd(), envPath) || envPath}`);
console.log(`  E-mail: ${email}`);
console.log(`  Conferência senha x hash: ${ok ? 'OK' : 'FALHOU'}`);
console.log('\n➜ Na Vercel (Settings › Environment Variables), cole EXATAMENTE (sem barras, sem aspas):');
console.log(`  ADMIN_EMAIL          = ${email}`);
console.log(`  ADMIN_PASSWORD_HASH  = ${hash}`);
console.log('  …e faça Redeploy.\n');
console.log('No computador, o "pnpm dev" já pega a mudança sozinho (não precisa reiniciar).');
if (!ok) process.exit(1);
