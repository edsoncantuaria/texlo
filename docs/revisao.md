# Verificação — Texlo

Data: 2026-12-12 · Branch: `rebrand-texlo`.

| Gate | Comando | Cobre |
|---|---|---|
| Lint, formatação, tipos | `npm run lint && npm run format:check && npm run typecheck` | `src/`, `test/`, `scripts/` |
| Unitários e integração | `npm test` | Assinatura do webhook, cliente da Cloud API, SMTP, janela de 24h, regras puras, rotas e disparo sobre D1 local |
| Ponta a ponta | `npm run test:e2e` | Worker real contra dublês de Graph API e SMTP |
| Build | `npm run build` | `wrangler deploy --dry-run` |

Não verificado: nada foi enviado pela Meta real nem por um provedor SMTP real, e não houve deploy. Faça o primeiro envio, o primeiro webhook e a primeira redefinição de senha logo após configurar as credenciais.
