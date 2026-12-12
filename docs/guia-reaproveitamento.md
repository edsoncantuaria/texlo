# Guia de reaproveitamento — Texlo

O **Texlo** foi desenhado como camada reutilizável da WhatsApp Cloud API para outros projetos (bots de atendimento, agendamento e plataformas de integração).

## O que reaproveitar direto

1. **Camada WhatsApp (`src/whatsapp/`):**
   - `credenciais.ts` e `provider.ts`: leitura das variáveis `META_*` e escolha do dono do número.
   - `meta-client.ts`: interface `WhatsAppProvider` e o `MetaProvider` (Cloud API).
   - `webhook.ts`: validação HMAC-SHA256 (`X-Hub-Signature-256`) em tempo constante + idempotência por `idempotency_key`.
   - `janela.ts`: cálculo e validação da janela de 24 horas da Meta.
   - `templates.ts`, `campanhas.ts`, `automacoes.ts`: regras puras sem dependência de framework.
2. **Schema D1 (`src/db/schema.ts` e `schema.sql`):**
   - Tabelas normalizadas de contatos, conversas, mensagens, templates, campanhas, automações e `webhook_events`.
3. **Blocos da landing (`config/planos.json`):**
   - Edite o JSON para ajustar nomes, descrições e links sem alterar código.
4. **Identidade (`public/css/texlo-*.css` e `src/views/layout.ts`):**
   - Cores em `texlo-base.css`; marca, índice e barra inferior em `layout.ts`.

## Passos para subir um novo projeto a partir do Texlo

```bash
cp .env.example .dev.vars
npm ci
npm run db:migrate:local
npm run dev
```

As variáveis e o deploy estão no [README](../README.pt-BR.md#configuração).
