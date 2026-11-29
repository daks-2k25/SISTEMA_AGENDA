# Siri e app Atalhos

Dois atalhos para perguntar à Siri sobre ganhos e agenda. Os endpoints devolvem **texto simples em português**,
pronto para a Siri falar.

| Atalho | Endereço | Exemplo de resposta |
|---|---|---|
| **Quanto ganhei** | `GET https://SEU-DOMINIO/api/shortcuts/resumo?periodo=mes` (ou `periodo=semana`) | “Este mês você recebeu R$ 1.200, gastou R$ 180 e ficou com R$ 1.020. Ainda tem R$ 150 a receber.” |
| **Minha agenda** | `GET https://SEU-DOMINIO/api/shortcuts/agenda?dia=amanha` (ou `dia=hoje`) | “Amanhã você tem Emily às 8h e Charlote às 14h.” |

Os endereços prontos (e a chave) aparecem no app em **Mais › Siri**, com botão de copiar.

Autenticação: header **`x-api-key`** com o valor de `SHORTCUTS_API_KEY`. Sem a chave certa a resposta é 401.

## Passo a passo (iPhone)

1. Abra o app **Atalhos** e toque em **+** (novo atalho).
2. Toque em **Adicionar Ação**, busque **Obter Conteúdo do URL** e escolha.
3. No campo **URL**, cole o endereço “Quanto ganhei” (mês).
4. Toque na setinha **›** da ação para ver mais opções:
   - **Método:** `GET`
   - **Cabeçalhos** › *Adicionar novo cabeçalho*: chave `x-api-key`, valor = a **Chave** mostrada no app.
5. Adicione a ação **Falar Texto** (ela usa automaticamente o resultado da ação anterior).
6. Toque no nome do atalho (no topo) e renomeie para **Quanto ganhei**.
7. Pronto: diga *“E aí Siri, quanto ganhei?”*.

Repita com o endereço “Minha agenda” (amanhã) e chame o atalho de **Minha agenda**.

Dica: dá para criar também “Agenda de hoje” (`dia=hoje`) e “Ganhos da semana” (`periodo=semana`).

## Testar pelo computador

```bash
curl -H "x-api-key: SUA_CHAVE" "https://SEU-DOMINIO/api/shortcuts/resumo?periodo=mes"
curl -H "x-api-key: SUA_CHAVE" "https://SEU-DOMINIO/api/shortcuts/agenda?dia=amanha"
```

> Não compartilhe a chave: com ela é possível ouvir os ganhos e a agenda. Para trocar, gere outra
> (`pnpm gen-vapid` sugere uma), atualize `SHORTCUTS_API_KEY` na Vercel, faça Redeploy e atualize os atalhos.
