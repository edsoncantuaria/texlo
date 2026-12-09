# Changelog

## 1.0.0 — 2026-12-09

- Fundação Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript strict na porta `8789`.
- Auth completa com PBKDF2-SHA256 (100.000 iterações), sessões httpOnly, rate limit e recuperação de senha.
- Guard rígido de ambiente (`APP_ENV=test` obrigatório) e `SimuladorProvider` / `MetaProvider` (Graph API v21.0).
- Webhook `GET`/`POST /webhooks/whatsapp` com HMAC-SHA256 em tempo constante, validação de timestamp e idempotência.
- Inbox em 3 colunas com regra de ticks na última mensagem real, janela de 24h (`scaleX` discreto), respostas rápidas `/` e notas internas.
- Templates com prévia ao vivo, campanhas com opt-in obrigatório, motor de automações + fora de horário, métricas com seletor de período + exportação CSV, monitor de webhooks, 9 estados do sistema e landing page com os 7 ajustes finais do portão Gemini Neon.
