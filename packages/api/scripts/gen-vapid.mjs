// Gera as chaves VAPID (Web Push) e também sugestões de tokens aleatórios.
// Uso: pnpm gen-vapid
import { randomBytes } from 'node:crypto';
import * as webpush from 'web-push';

const keys = webpush.generateVAPIDKeys();
const token = (n) => randomBytes(n).toString('base64url');

console.log('\nCopie para apps/web/.env e para a Vercel:\n');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log('VAPID_SUBJECT=mailto:seu-email@exemplo.com');
console.log('\nSugestões de segredos (opcional):\n');
console.log(`JWT_SECRET=${token(48)}`);
console.log(`CALENDAR_TOKEN=${token(24)}`);
console.log(`CRON_SECRET=${token(32)}`);
console.log(`SHORTCUTS_API_KEY=${token(24)}`);
console.log('');
