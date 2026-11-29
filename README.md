# Minha Agenda — sistema da diarista

App (PWA) para organizar a agenda e as finanças das diárias, feito para iPhone.
Especificação completa em [docs/PROJETO.md](docs/PROJETO.md).

**Arquitetura: um único projeto na Vercel.** O Next.js (`apps/web`) serve as telas e, na rota
`apps/web/app/api/[...path]/route.ts`, repassa todo `/api/*` para a aplicação NestJS (`packages/api`)
via Fastify `inject`. Front e API ficam no mesmo domínio: sem CORS, sem rewrites, uma lista só de variáveis.

```
apps/web          Next.js 16 (App Router) — telas, PWA, ponte /api/* -> Nest  (único deploy)
packages/api      NestJS 12 + Fastify + Prisma 7 (biblioteca: getNestApp())
packages/shared   tipos, enums e helpers de data/dinheiro
docs/             PROJETO.md (spec) e ATALHOS.md (Siri)
```

---

## 1. Rodar localmente

Pré-requisitos: **Node 20.19+** (testado no 26) e **pnpm** (`npm i -g pnpm`).

```bash
pnpm install                       # instala tudo e gera o Prisma Client
cp apps/web/.env.example apps/web/.env
```

Preencha `apps/web/.env` (é o **único** arquivo de variáveis). Para gerar os valores:

```bash
pnpm set-password                  # e-mail + senha do login: grava direto no .env e mostra o valor p/ Vercel
pnpm hash-password                 # (alternativa) só gera o hash para você copiar
pnpm gen-vapid                     # chaves VAPID + sugestões de JWT_SECRET, CALENDAR_TOKEN, CRON_SECRET, SHORTCUTS_API_KEY
```

> ⚠️ No arquivo `.env` os `$` do hash precisam estar escapados (`\$2b\$12\$...`) — o script já mostra assim.
> Na Vercel, cole o hash **sem** as barras.

### Banco de dados

**Opção A — Neon (recomendado, é o mesmo da produção):** veja a seção 2 e cole `DATABASE_URL` e `DIRECT_URL`.

**Opção B — Postgres local sem instalar nada (PGlite):**

```bash
pnpm db:local     # deixe rodando num terminal (porta 5433, dados em .pglite/)
```
e use no `.env`:
```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
DIRECT_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
```

Depois crie as tabelas e a agenda inicial:

```bash
pnpm db:migrate   # aplica as migrações (prisma migrate dev)
pnpm db:seed      # Caryn, Emily (+Marmita), Tila, Katie (quinzenal), Charlote — valor 0 e 08:00
```

Para ver o app "cheio" (só em banco local — **apaga** clientes, atendimentos, gastos e folgas):

```bash
pnpm db:seed-demo # clientes completos, ~3 meses de histórico pago/pendente, gastos e uma folga
```

### Subir

```bash
pnpm dev          # tsc --watch (shared + api) e next dev juntos -> http://localhost:3000
```

Mudanças em `packages/api` são recompiladas e a app Nest é recriada sozinha (hot reload).

Outros comandos:

| Comando | O que faz |
|---|---|
| `pnpm test` | testes unitários da recorrência (Vitest) |
| `pnpm lint` | ESLint em tudo |
| `pnpm build` | build completo (shared → api → next) |
| `pnpm --filter @app/web start` | servidor de produção local |

Para testar no iPhone na mesma rede Wi‑Fi: `pnpm --filter @app/web dev -- -H 0.0.0.0` e abra
`http://IP-DO-PC:3000`. (Lembretes/push exigem HTTPS — teste esses no deploy.)

---

## 2. Criar o banco no Neon

**Pela Vercel (mais fácil):** no projeto da Vercel › **Storage** › **Create Database** › **Neon** (Marketplace).
A integração cria o banco e já adiciona as variáveis. Confira se existem `DATABASE_URL` (com `-pooler` no host)
e crie/ajuste `DIRECT_URL` com a conexão **sem** `-pooler` (a integração costuma criar como `DATABASE_URL_UNPOOLED`;
copie o valor para `DIRECT_URL`).

**Pelo site do Neon:** crie um projeto em <https://neon.tech> (região São Paulo, `sa-east-1`) › **Connect**:
- *Pooled connection* → `DATABASE_URL`
- *Direct connection* (desligue "Connection pooling") → `DIRECT_URL`

Aplique as migrações e o seed a partir do seu computador (com essas URLs no `apps/web/.env`):

```bash
pnpm db:deploy    # prisma migrate deploy (produção)
pnpm db:seed
```

---

## 3. Deploy na Vercel (UM projeto só)

1. Suba o repositório para o GitHub.
2. Na Vercel: **Add New › Project** › importe o repositório.
3. **Root Directory:** `apps/web` (a Vercel detecta o pnpm workspace e instala a partir da raiz).
4. **Framework:** Next.js. **Build Command:** deixe o padrão (`pnpm build` → roda
   `pnpm --filter @app/shared build && pnpm --filter @app/api build && next build`). Install Command padrão.
5. **Environment Variables** (Production e Preview) — todas abaixo.
6. **Deploy.** O `apps/web/vercel.json` registra o Cron diário automaticamente.

### Variáveis de ambiente

| Variável | Obrigatória | Para quê |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon, conexão *pooled* (usada pelo app) |
| `DIRECT_URL` | ✅ | Neon, conexão direta (migrações) |
| `JWT_SECRET` | ✅ | assina a sessão (texto aleatório longo) |
| `ADMIN_EMAIL` | ✅ | e-mail do login |
| `ADMIN_PASSWORD_HASH` | ✅ | hash bcrypt (`pnpm hash-password`) — na Vercel **sem** `\` |
| `CALENDAR_TOKEN` | Calendário | parte secreta do link do feed iCal |
| `VAPID_PUBLIC_KEY` | Lembretes | `pnpm gen-vapid` |
| `VAPID_PRIVATE_KEY` | Lembretes | `pnpm gen-vapid` |
| `VAPID_SUBJECT` | Lembretes | `mailto:seu-email` |
| `CRON_SECRET` | Lembretes | a Vercel envia `Authorization: Bearer <CRON_SECRET>` no Cron |
| `SHORTCUTS_API_KEY` | Siri | header `x-api-key` dos Atalhos |
| `ENABLE_EXPERIMENTAL_COREPACK` | ✅ (build) | valor `1` — faz a Vercel usar o pnpm 12 definido em `packageManager` |

### Checklist de deploy

- [ ] Root Directory = `apps/web`
- [ ] `ENABLE_EXPERIMENTAL_COREPACK=1` cadastrada (senão a Vercel usa outro pnpm e o install falha)
- [ ] Todas as variáveis acima cadastradas (hash sem `\`)
- [ ] `pnpm db:deploy` rodado contra o Neon (e `pnpm db:seed` na primeira vez)
- [ ] `https://SEU-DOMINIO/api/health` responde `{"status":"ok","database":"ok"}`
- [ ] Login funciona e continua logado depois de fechar o app
- [ ] Vercel › Settings › **Cron Jobs** mostra `/api/cron/daily` às `0 23 * * *` (20h de Brasília)
- [ ] Em "Mais › Lembretes" (no app instalado) → Ativar → "Enviar notificação de teste"
- [ ] Em "Mais › Calendário do iPhone" → assinar o calendário
- [ ] Em "Mais › Siri" → criar os atalhos ([docs/ATALHOS.md](docs/ATALHOS.md))

> Para trocar a senha: rode `pnpm set-password` (grava no `.env` e confere), cole o `ADMIN_PASSWORD_HASH` que ele mostra na Vercel e faça **Redeploy**.

---

## 4. Instalar no iPhone (Tela de Início)

1. Abra o endereço do app no **Safari**.
2. Toque em **Compartilhar** (quadrado com seta para cima).
3. Toque em **Adicionar à Tela de Início** › **Adicionar**.
4. Abra sempre pelo ícone **Minha Agenda** (tela cheia; necessário para os lembretes — iOS 16.4+).

---

## Notas técnicas

- **Ponte Next → Nest** (`apps/web/app/api/[...path]/route.ts`): converte método, URL com query, headers e body para
  `fastify.inject`, devolve status, headers (múltiplos `Set-Cookie`) e corpo binário via `rawPayload` (PDF).
- **Cold start:** `getNestApp()` guarda a app em `globalThis`; só a primeira requisição de uma instância paga o
  bootstrap (~0,4 s). As seguintes respondem em milissegundos. `GET /api/health` mostra `bootedAt`.
- **Prisma 7** usa driver adapter (`@prisma/adapter-pg`) e compilador de queries em WASM — não há binário nativo
  para empacotar na função serverless.
- **pnpm `nodeLinker: hoisted`** (em `pnpm-workspace.yaml`): `node_modules` plano, para o runtime da Vercel
  resolver os pacotes externos do Nest/Prisma a partir de `apps/web`.
- **Segurança:** guard JWT global no Nest (rotas abertas só com `@Public`), cookie `HttpOnly; Secure; SameSite=Lax`
  de 90 dias, rate limit no login (8 tentativas / 15 min por IP), headers de segurança + CSP em produção,
  feed iCal/Cron/Atalhos protegidos por segredo próprio com comparação em tempo constante.
- **Rotas públicas** (não passam pelo login): `/api/health`, `/api/auth/login|logout`, `/api/calendar/{token}.ics`,
  `/api/cron/daily`, `/api/shortcuts/*`. O `proxy.ts` do Next não intercepta `/api/*`.
