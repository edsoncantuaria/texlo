# Decisões técnicas e de design — Texlo

## 1. Stack e arquitetura
- **Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript (strict)** na porta local `8789` (sem conflito com Cofre `8787` e Fita `8788`).
- **Fontes auto-hospedadas** (Libre Baskerville, Source Sans 3 variável e IBM Plex Mono em `public/fonts/`, dos pacotes `@fontsource`), zero CDN em runtime.
- **Auth PBKDF2-SHA256** (100.000 iterações via WebCrypto), sessões com cookie `httpOnly`, tokens de redefinição de uso único enviados por e-mail.

## 2. Produção

| Decisão | Motivo | Custo aceito |
|---|---|---|
| `MetaProvider` é o único provedor; os dublês vivem em `test/` e são alcançados por `META_GRAPH_BASE_URL` e `SMTP_*` | Não existe caminho de produção que finja um envio | Desenvolvimento local exige credenciais para enviar |
| Um número por deploy; a conta mais antiga é a dona | As credenciais são do ambiente, e o webhook não sabe a qual login pertence | Não há inbox de equipe entre logins |
| Webhook aceita só o formato da Meta com HMAC do app secret | A Meta não envia timestamp; a idempotência por id do evento trata reentregas | Um evento capturado só poderia ser repetido sem efeito novo |
| Estado de mensagem só avança (enviada → entregue → lida) e falha é terminal | A Meta não garante ordem de entrega dos webhooks | — |
| Cliente SMTP próprio sobre `cloudflare:sockets` | Sem dependência nova; Workers não roda bibliotecas SMTP de Node | Só `AUTH LOGIN`, texto simples |
| Falha de SMTP responde erro mesmo revelando que o e-mail existe | Nunca responder "ok" para um e-mail que não saiu | Enumeração possível apenas durante uma falha, com limite por IP |
| Destinatário é reservado no banco antes do envio | Cron e disparo imediato não repetem mensagem | Se o Worker morrer entre reserva e envio, o destinatário fica como não enviado |
| Contato recebido entra sem opt-in | Escrever para o número não autoriza campanha | A equipe registra o opt-in contato a contato |
| Sem `database_id` no `wrangler.jsonc` | O id é de cada conta Cloudflare | Um passo manual no deploy |
| Sem pagamento | O produto não cobra nada e não tem tela de plano | — |
| Inglês por padrão; `?lang=` grava o cookie `texlo_lang` | Starter com público internacional; pt-BR e es completos, com paridade de chaves verificada pelo `tsc` | Webhook e dados de exemplo seguem em português |

## 3. Identidade

| Decisão | Como está aplicada |
|---|---|
| Mesa clara de mensagens | Fundo `#F5F6FA`, superfícies brancas, tinta `#1B1D2A`, acento anil `#312E81`; sem verde nem azul-esverdeado |
| Forma | Raio 3px nos controles e 4px nos painéis |
| Navegação | Barra superior com filete de 2px na área ativa, conta no avatar; no celular, barra inferior com cinco áreas e Configurações no menu da conta |
| Estados de mensagem | Enviada e entregue neutras, lida em anil, falha em vermelho, sempre com ícone Tabler e rótulo |
| Elemento memorável | Faixa enviada → entregue → lida → falhou na landing |
| Movimento | Só `transform` e `opacity`, uma passagem; com `prefers-reduced-motion` a etapa atual fica parada em "enviada" |

Os tokens ficam em `public/css/texlo-base.css`.

## 4. Referência de código limpo

| Regra | Alvo | Como o Texlo aplica |
|---|---|---|
| Tamanho de arquivo de produção | ≤ 300 linhas | Nenhum arquivo de `src/` passa de 300 linhas |
| Escapes de tipo (`any`, `@ts-ignore`) | 0 | ESLint `@typescript-eslint/no-explicit-any: error` + `tsc --noEmit` |
| Depuração (`console.log`) | 0 | ESLint `no-console` (apenas `warn`/`error`) |
| Segredos no git | 0 | Somente nomes em `.env.example` |
| Confirmações destrutivas | Modal próprio | Zero `alert()` / `confirm()` / `prompt()` |
