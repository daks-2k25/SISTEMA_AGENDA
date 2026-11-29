// Gera o hash bcrypt da senha do login.
// Uso: pnpm hash-password            (pergunta a senha)
//      pnpm hash-password "minhaSenha"
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

const password = process.argv[2] ?? (await ask('Digite a senha que ela vai usar no login: '));
if (!password || password.length < 6) {
  console.error('A senha precisa ter pelo menos 6 caracteres.');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
const escaped = hash.replace(/\$/g, '\\$');

console.log('\nHash gerado:\n');
console.log('➜ Na Vercel (Settings > Environment Variables), cole o valor exatamente assim:');
console.log(`  ADMIN_PASSWORD_HASH = ${hash}\n`);
console.log('➜ No arquivo apps/web/.env (local), use com os "$" escapados:');
console.log(`  ADMIN_PASSWORD_HASH=${escaped}\n`);
