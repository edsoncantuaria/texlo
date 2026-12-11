# Decisões técnicas e de design — Visto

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
| Contato recebido entra sem opt-in | Escrever para a empresa não autoriza campanha | A equipe registra o opt-in contato a contato |
| Sem `database_id` no `wrangler.jsonc` | O id é de cada conta Cloudflare | Um passo manual no deploy |
| Sem pagamento | O produto não cobra nada; os planos da landing são texto de `config/planos.json` | — |

## 3. Os 7 ajustes finais do portão Gemini Neon (aplicados na implementação)
1. **Inversão dos balões:** cliente em **branco** (`#FFFFFF` + borda hairline), empresa em **azul suave** (`#E3F0F7` `--visto-claro`). Esta decisão **inverte** propositalmente a convenção inicial do README do mockup (`#D6E9F5` para cliente / branco para empresa) por determinação explícita do portão de aprovação Gemini Neon para leitura natural de envio.
2. **Badges de status em soft tint:** removido o preenchimento azul sólido de `.chip-resolvida`, `.chip-aprovado`, `.chip-concluida` e `.chip-ok` (agora fundo `--visto-claro`, texto `--visto-escuro` e borda `#B7D7EA`).
3. **Padronização de badges e rodapés de card:** uma única família `.chip` e rodapé `.card-foot` padronizado (`min-height: 44px`, borda superior hairline) em templates, campanhas, métricas e configurações.
4. **Filtros do inbox em uma única linha:** `.inbox-filters .filter-pills` sem quebra em desktop e mobile (rolagem horizontal discreta no mobile).
5. **Seletor de período em Métricas + teto do eixo Y com folga:** seletor funcional (`7d`, `30d`) e `calcularTetoEixoY()` arredondando acima do pico (`maxVal * 1.18`).
6. **Compositor com ícones e ghost button:** controles por ícones SVG (`template`, `nota`) e botão de envio `.btn-send-ghost` (contorno visto, sólido no hover/foco).
7. **Seção escura (`#1B2432`) na landing:** a seção `#nao-faz` usa fundo `--tinta` com contraste AA/AAA para quebrar o ritmo claro da página.

## 4. Referência de código limpo

| Regra | Alvo | Como o Visto aplica |
|---|---|---|
| Tamanho de arquivo de produção | ≤ 300 linhas | Nenhum arquivo de `src/` passa de 300 linhas |
| Escapes de tipo (`any`, `@ts-ignore`) | 0 | ESLint `@typescript-eslint/no-explicit-any: error` + `tsc --noEmit` |
| Depuração (`console.log`) | 0 | ESLint `no-console` (apenas `warn`/`error`) |
| Segredos no git | 0 | Somente nomes em `.env.example` |
| Confirmações destrutivas | Modal próprio | Zero `alert()` / `confirm()` / `prompt()` |
