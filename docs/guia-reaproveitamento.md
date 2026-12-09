# Guia de reaproveitamento — Visto

O **Visto** foi desenhado como camada reutilizável da WhatsApp Cloud API para outros projetos (bots de atendimento, agendamento e plataformas de integração).

## O que reaproveitar direto

1. **Camada WhatsApp (`src/whatsapp/`):**
   - `guard.ts`: trava de ambiente (`APP_ENV=test`) e auditoria.
   - `meta-client.ts`: interface `WhatsAppProvider` com `SimuladorProvider` e `MetaProvider`.
   - `webhook.ts`: validação HMAC-SHA256 (`X-Hub-Signature-256`) em tempo constante + idempotência por `idempotency_key`.
   - `janela.ts`: cálculo e validação da janela de 24 horas da Meta.
   - `templates.ts`, `campanhas.ts`, `automacoes.ts`: regras puras sem dependência de framework.
2. **Schema D1 (`src/db/schema.ts` e `schema.sql`):**
   - Tabelas normalizadas de contatos, conversas, mensagens, templates, campanhas, automações e `webhook_events`.
3. **Configuração de planos (`config/planos.json`):**
   - Edite o JSON para ajustar nomes, descrições e valores sem alterar código.

## Passos para subir um novo projeto a partir do Visto

```bash
cp .env.example .dev.vars
npm install
npm run db:migrate:local
npm run seed
npm run dev
```

Quando for ativar credenciais reais da Meta em ambiente próprio de produção, configure `META_APP_ID`, `META_PHONE_NUMBER_ID`, `META_ACCESS_TOKEN`, `META_WEBHOOK_SECRET` e `META_WEBHOOK_VERIFY_TOKEN` via `wrangler secret put` (nunca no git).
