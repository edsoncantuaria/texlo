# Decisões técnicas e de design — Visto

## 1. Stack e arquitetura
- **Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript (strict)** na porta local `8789` (sem conflito com Cofre `8787` e Fita `8788`).
- **Fontes auto-hospedadas** (`Sora` + `Space Mono` em `public/fonts/`), zero CDN em runtime.
- **Auth PBKDF2-SHA256** (100.000 iterações via WebCrypto), sessões com cookie `httpOnly`, tokens de reset de uso único logados apenas no servidor.

## 2. Guard de ambiente e simulador determinístico
- `src/whatsapp/guard.ts` exige `APP_ENV=test` explícito e recusa `production` ou `WHATSAPP_MODE=production`, registrando auditoria na tabela `eventos`.
- `WhatsAppProvider` separa `SimuladorProvider` (padrão sem token real, número simulado `+55 (11) 90000-0000`, selo `TESTE`) de `MetaProvider` (`graph.facebook.com/v21.0`, timeout e retry 1×).

## 3. Os 7 ajustes finais do portão Gemini Neon (aplicados na implementação)
1. **Inversão dos balões:** cliente em **branco** (`#FFFFFF` + borda hairline), empresa em **azul suave** (`#E3F0F7` `--visto-claro`). Esta decisão **inverte** propositalmente a convenção inicial do README do mockup (`#D6E9F5` para cliente / branco para empresa) por determinação explícita do portão de aprovação Gemini Neon para leitura natural de envio.
2. **Badges de status em soft tint:** removido o preenchimento azul sólido de `.chip-resolvida`, `.chip-aprovado`, `.chip-concluida` e `.chip-ok` (agora fundo `--visto-claro`, texto `--visto-escuro` e borda `#B7D7EA`).
3. **Padronização de badges e rodapés de card:** uma única família `.chip` e rodapé `.card-foot` padronizado (`min-height: 44px`, borda superior hairline) em templates, campanhas, métricas e configurações.
4. **Filtros do inbox em uma única linha:** `.inbox-filters .filter-pills` sem quebra em desktop e mobile (rolagem horizontal discreta no mobile).
5. **Seletor de período em Métricas + teto do eixo Y com folga:** seletor funcional (`01–09 dez`, `7d`, `30d`) e `calcularTetoEixoY()` arredondando acima do pico (`maxVal * 1.18`).
6. **Compositor com ícones e ghost button:** controles por ícones SVG (`anexo`, `template`, `nota`) e botão de envio `.btn-send-ghost` (contorno visto, sólido no hover/foco).
7. **Seção escura (`#1B2432`) na landing:** a seção `#nao-faz` usa fundo `--tinta` com contraste AA/AAA para quebrar o ritmo claro da página.

## 4. Referência de código limpo

| Regra | Alvo | Como o Visto aplica |
|---|---|---|
| Tamanho de arquivo de produção | ≤ 300 linhas | Verificado via `medir_codigo.py` (0 arquivos > 300 linhas) |
| Escapes de tipo (`any`, `@ts-ignore`) | 0 | ESLint `@typescript-eslint/no-explicit-any: error` + `tsc --noEmit` |
| Depuração (`console.log`) | 0 | ESLint `no-console` (apenas `warn`/`error`) |
| Segredos no git | 0 | Somente nomes em `.env.example`; tokens demo contêm `exemplo` |
| Confirmações destrutivas | Modal próprio | Zero `alert()` / `confirm()` / `prompt()` |
