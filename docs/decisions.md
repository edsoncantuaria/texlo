# Decisões técnicas e de design — Texlo

## 1. Stack e arquitetura
- **Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript (strict)** na porta local `8789` (sem conflito com Cofre `8787` e Fita `8788`).
- **Fontes auto-hospedadas** (`Sora` + `Space Mono` em `public/fonts/`), zero CDN em runtime.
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
| Sem pagamento | O produto não cobra nada; os blocos "Pontos de partida" da landing são texto de `config/planos.json` | — |

## 3. Identidade

| Decisão | Como está aplicada |
|---|---|
| Campo azul-petróleo `#0A4D73` | Fundo do console e da landing; superfícies claras `#EAF4FA` com tinta `#0C2233` |
| Selo e carimbo | Folhas com picote, raio de 3px, estados inclinados como carimbo |
| Índice de páginas | No desktop a navegação é um sumário numerado e a conversa é a página; no celular, barra inferior |
| Estados de mensagem | Enviada, entregue (`#35A7E8`), lida (`#25C26E`) e falha (`#C0392B`), sempre com ícone e rótulo sobre fundo que mantém o contraste |
| Movimento | Só `transform` e `opacity`: o carimbo bate e os ticks acendem em sequência; `prefers-reduced-motion` desliga |
| Balões | A pessoa em branco, a equipe em azul claro |

Os tokens ficam em `public/css/texlo-base.css`.

## 4. Referência de código limpo

| Regra | Alvo | Como o Texlo aplica |
|---|---|---|
| Tamanho de arquivo de produção | ≤ 300 linhas | Nenhum arquivo de `src/` passa de 300 linhas |
| Escapes de tipo (`any`, `@ts-ignore`) | 0 | ESLint `@typescript-eslint/no-explicit-any: error` + `tsc --noEmit` |
| Depuração (`console.log`) | 0 | ESLint `no-console` (apenas `warn`/`error`) |
| Segredos no git | 0 | Somente nomes em `.env.example` |
| Confirmações destrutivas | Modal próprio | Zero `alert()` / `confirm()` / `prompt()` |
