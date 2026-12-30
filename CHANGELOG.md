# Changelog

## Não lançado — 2026-12-30

### Mudou
- Identidade de mesa clara de mensagens: fundo `#F5F6FA`, acento anil `#312E81`, Libre Baskerville, Source Sans 3 e IBM Plex Mono, raios 3 e 4px, ícones Tabler.
- Navegação do console em barra superior, conta no avatar e barra inferior no celular.
- Landing em uma coluna, faixa do ciclo da mensagem, três capacidades e fecho.
- Interface em inglês por padrão, com pt-BR e es completos e seletor por bandeiras.
- Carregamento, vazio e erro com ação útil nas áreas do console; falha de rede tratada.
- Até 640px, as tabelas de métricas, campanhas e webhook viram cards com rótulo em cada campo.

### Removido
- `config/planos.json`, os blocos "Pontos de partida" e a prova interativa da landing.

## Não lançado — 2026-12-13

### Mudou
- A identidade declarada em `docs/decisions.md` passa a valer de fato: campo azul-petróleo `#0A4D73` como fundo da landing e do console, folhas claras `#EAF4FA` com tinta `#0C2233`, raio 3 e picote de selo desenhado em CSS.
- Fontes `Sora` (display e UI) e `Space Mono` (wamid, status, código) auto-hospedadas em `public/fonts/` a partir dos pacotes `@fontsource`; Inter removida.
- A landing vira uma folha de protocolo sobre o campo: navegação por índice numerado (01 Template, 02 Janela, 03 Envio, 04 Webhook, 05 Inbox) e prova interativa do ciclo de uma mensagem — template aprovado, janela de 24h com contagem, ticks acendendo em sequência e carimbo do webhook assinado, com botões para rodar e simular falha.
- Módulos e pontos de partida deixam de ser grade de cards e viram protocolos numerados, empilhados e deslocados.
- No console logado, a navegação sobe para um índice lateral numerado em petróleo-escuro; topbar e barra móvel seguem em campo, e o conteúdo fica em folhas claras.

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
