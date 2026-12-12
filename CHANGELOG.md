# Changelog

## Não lançado — 2026-12-12

### Mudou
- O projeto passa a se chamar **Texlo** (antes, Visto) e é apresentado como starter para desenvolvedor.
- Identidade nova: campo azul-petróleo, folhas com picote de selo, navegação em índice de páginas, carimbos de estado e landing em documento contínuo.
- Estados de mensagem sempre com ícone e rótulo.
- Códigos de erro passam de `VISTO-*` para `TEXLO-*`, o cookie de sessão para `texlo_session` (sessões abertas precisam entrar de novo) e o CSV para `texlo-metricas-*.csv`.
- O banco D1 passa a se chamar `texlo-db`.

## 2026-12-11

### Mudou
- A Cloud API da Meta é o único provedor de WhatsApp, configurado por variáveis de ambiente. Removidos a trava `APP_ENV=test`, o simulador, o seletor teste/produção e as credenciais de exemplo no banco.
- Webhook no formato oficial da Meta, só com `X-Hub-Signature-256` válida; o estado das mensagens e das campanhas vem dele.
- Recuperação de senha por SMTP real, com erro visível quando não há SMTP ou o envio falha.
- Métricas calculadas das mensagens registradas (7 ou 30 dias), no lugar da tabela de números fixos.
- Templates são enviados e sincronizados com a Meta.
- `database_id` do D1 sai do repositório e passa a ser um passo do deploy.
- Seed opcional, local, com login escolhido por quem executa.

### Corrigido
- O navegador marcava mensagens como entregues e lidas por temporizador.
- Contato que escrevia para o número entrava com opt-in de campanha; agora a equipe registra a autorização.
- Disparos simultâneos podiam enviar a mesma campanha duas vezes e reabrir campanha cancelada.
- O seletor de campanha oferecia templates com variáveis, sempre recusados.
- Nomes de atendente sem escape nas listas de seleção.
- Taxa de resposta passava de 100%: agora conta mensagens lidas que receberam resposta.
- Textos da landing e dos planos prometiam mídia, múltiplos atendentes e fila dedicada.

## 1.0.0 — 2026-12-09

- Fundação Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript strict na porta `8789`.
- Auth completa com PBKDF2-SHA256 (100.000 iterações), sessões httpOnly, rate limit e recuperação de senha.
- Guard rígido de ambiente (`APP_ENV=test` obrigatório) e `SimuladorProvider` / `MetaProvider` (Graph API v21.0).
- Webhook `GET`/`POST /webhooks/whatsapp` com HMAC-SHA256 em tempo constante, validação de timestamp e idempotência.
- Inbox em 3 colunas com regra de ticks na última mensagem real, janela de 24h (`scaleX` discreto), respostas rápidas `/` e notas internas.
- Templates com prévia ao vivo, campanhas com opt-in obrigatório, motor de automações + fora de horário, métricas com seletor de período + exportação CSV, monitor de webhooks, 9 estados do sistema e landing page.
