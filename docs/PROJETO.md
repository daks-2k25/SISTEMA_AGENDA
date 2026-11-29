# Sistema da Diarista — Especificação

Sistema para uma diarista organizar agenda e finanças. Ela usa iPhone, então tudo é **100% mobile-first**.
Idioma **pt-BR**, moeda **BRL**, fuso **America/Sao_Paulo**.

## Stack e arquitetura (UM ÚNICO projeto na Vercel)

- Monorepo **pnpm workspaces**:
  - `apps/web` → Next.js (App Router, TypeScript). É o **ÚNICO** projeto publicado na Vercel (Root Directory = `apps/web`).
  - `packages/api` → aplicação NestJS (TypeScript, ESM) organizada como biblioteca: exporta `getNestApp()`, que cria
    (uma única vez, com cache em `globalThis`) a app Nest usando `@nestjs/platform-fastify`, com `setGlobalPrefix('api')`,
    e retorna a instância já inicializada (`await app.init()` e `await app.getHttpAdapter().getInstance().ready()`).
    Compilada com `tsc` (`experimentalDecorators` + `emitDecoratorMetadata`) para `packages/api/dist`.
  - `packages/shared` → tipos, enums e helpers de data/dinheiro compartilhados (compilado para `packages/shared/dist`).
- **Ponte Next → Nest**: `apps/web/app/api/[...path]/route.ts` com `runtime = 'nodejs'` e `dynamic = 'force-dynamic'`,
  exportando GET, POST, PUT, PATCH, DELETE e OPTIONS. Cada handler converte o `Request` (método, URL com query string,
  headers, body) para `fastify.inject(...)` e devolve um `Response` com status, headers (incluindo múltiplos `Set-Cookie`)
  e corpo binário (`rawPayload`, usado no PDF).
- `next.config.ts`: `serverExternalPackages` com `@nestjs/*`, `fastify`, `@prisma/client`, `pg`, `pdfkit`, `web-push` etc.
- **Build na Vercel**: o script `build` do web compila antes `packages/shared` e `packages/api`
  (`pnpm --filter @app/shared build && pnpm --filter @app/api build && next build`). O build do api roda `prisma generate`.
- **Banco**: Neon Postgres com **Prisma 7** (schema em `packages/api/prisma`, config em `packages/api/prisma.config.ts`).
  Prisma 7 usa *driver adapter* (`@prisma/adapter-pg`) — não há binário Rust no runtime, o que simplifica o serverless.
  `DATABASE_URL` (pooled, usada pela app) e `DIRECT_URL` (migrações).
- **UI**: Tailwind v4 + componentes no estilo shadcn/ui (em `apps/web/components/ui`), TanStack Query no front.
  Cores provisórias em CSS variables (`apps/web/app/globals.css`): rosa (primária), marrom (secundária/destaques),
  cinza (neutros). O design final virá depois → tudo centralizado em tokens.
- **Datas**: date-fns + date-fns-tz. Datas guardadas como `DATE` e horários como `"HH:mm"`, sempre em America/Sao_Paulo.
  Na API, datas trafegam como string `"yyyy-MM-dd"`.
- **Dinheiro**: inteiro em **centavos** no banco; formatado com `Intl` pt-BR BRL.
- **Envs**: um único lugar — `apps/web/.env` (modelo em `apps/web/.env.example`).

## Funcionalidades (visão geral)

1. **Clientes**: nome, telefone (botão "Abrir conversa no WhatsApp" via wa.me, só abre a conversa), endereço (botões
   Google Maps e Waze), observações (chave, alarme, pets, produtos), ativo/inativo.
2. **Regras de recorrência** por cliente: dia da semana, intervalo em semanas (1 = toda semana, 2 = a cada 15 dias),
   data âncora (define a paridade quinzenal), horário de início, valor da diária, extras padrão (ex.: "Marmita" com valor
   próprio), data início/fim.
3. **Atendimentos** (ocorrências): gerados a partir das regras e materializados no banco para as próximas 8 semanas
   (idempotente, único por regra + data original). Também é possível criar atendimento avulso. Campos: data, horário,
   data original, status (AGENDADO, FEITO, CANCELADO), flag "modificado manualmente", valor (snapshot — o histórico nunca
   muda se o preço da regra mudar), extras (descrição + valor), pagamento (PENDENTE/PAGO), forma (PIX, DINHEIRO,
   TRANSFERENCIA, OUTRO), data do pagamento, observação.
4. Reagendar ou cancelar afeta só aquela ocorrência. Editar uma regra regenera apenas ocorrências futuras AGENDADAS e
   não modificadas.
5. Mais de um atendimento por dia (ex.: quinta tem Emily e Charlote).
6. **Folgas/férias**: períodos bloqueados; ocorrências nesse período não são geradas (com aviso).
7. **Feriados nacionais** via BrasilAPI (`https://brasilapi.com.br/api/feriados/v1/{ano}`), em cache no banco, exibidos na
   agenda com aviso nos atendimentos que caem em feriado.
8. **Financeiro**: gastos com categoria (GASOLINA, PRODUTOS, ALIMENTACAO, TRANSPORTE, OUTROS), data, descrição, valor.
   Painel com recebido, a receber, previsto, gastos e lucro por semana/mês, e ganho por cliente. Exportação CSV e PDF.
9. **Integrações**: feed iCal para assinar no Calendário do iPhone; lembretes por Web Push com Vercel Cron diário;
   endpoints para a Siri/app Atalhos ("quanto ganhei este mês", "agenda de amanhã").
10. **Login único**, sem tela de cadastro. Credenciais via env (`ADMIN_EMAIL` e `ADMIN_PASSWORD_HASH` com bcrypt).
    Sessão JWT longa (90 dias) em cookie httpOnly, Secure, SameSite=Lax.

## Regras de UX

- Mobile-first para iPhone: botões grandes (mín. 44px), fonte base 16px+ (evita zoom do iOS em inputs), poucos toques,
  respeitar safe-area (`env(safe-area-inset-*)`).
- Navegação inferior fixa: **Hoje, Agenda, Clientes, Financeiro, Mais**.
- Tela inicial = "Hoje".
- Textos simples, em português, para uma usuária não técnica.
- Bottom sheets/drawers em vez de modais centrais; feedback com toast.

## Agenda atual (seed)

- Segunda: Caryn
- Terça: Emily (+ extra "Marmita")
- Quarta: Tila; Katie a cada 15 dias
- Quinta: Emily e Charlote

Valores e horários são preenchidos por ela no app (seed com valor 0 e horário 08:00, e aviso "complete os dados" na
tela de clientes).

## Convenções de implementação

- Dia da semana: `0 = domingo … 6 = sábado` (igual a `Date.getUTCDay()`).
- Datas na API: `"yyyy-MM-dd"`; no banco, coluna `DATE` (Prisma devolve `Date` à meia-noite UTC — converter com os
  helpers `toDbDate` / `fromDbDate` de `packages/api/src/common/dates.ts`).
- Valor total de um atendimento = `priceCents + soma(extras.priceCents)`.
- Financeiro usa a **data do atendimento** para recebido / a receber / previsto, e a data do gasto para gastos.
  - Recebido = atendimentos não cancelados com pagamento PAGO.
  - A receber = atendimentos FEITO com pagamento PENDENTE.
  - Previsto = todos os atendimentos não cancelados (agendados + feitos).
  - Lucro = recebido − gastos.
- Horizonte de geração guardado em `AppState` (chave `generatedUntil`).
