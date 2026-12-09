# Revisão e evidências — Visto

Data: 2026-12-09 · Branch: `work` · Stack: Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript (strict) · Porta local: `8789`.

## Comandos rodados e resultados reais

| Gate | Comando | Resultado |
|---|---|---|
| Migração + Seed | `npm run db:migrate:local && npm run seed` | 22 comandos DDL + 79 comandos seed OK (Pizzaria Forno Alto) |
| Lint | `npm run lint` | 0 erros, 0 warnings |
| Formatação | `npm run format:check` | 100% Prettier OK |
| Typecheck | `npm run typecheck` | 0 erros (`strict: true`, `noUncheckedIndexedAccess: true`) |
| Testes unitários (Vitest) | `npm run test` | **9/9 aprovados** (`test/unit/whatsapp.test.ts`) |
| Testes E2E (Playwright) | `npm run test:e2e` | **9/9 aprovados** (0 console errors, 0 pageerrors, 0 failed requests, 0 overflow em 1440 e 390) |
| Build Workers | `npm run build` | OK (`408.52 KiB` / gzip `88.02 KiB`) |
| Código limpo | `python3 ~/projetos-nvme/_padrao/medir_codigo.py .` | **52 arq. prod · 0 >300 · 0 >500 · 0 escapes · 0 depuração · 0 TODO** |
| Capturas + OG + GIF | `npm run screenshots && npm run preview:gif` | 14 PNGs + `og.png` (1280×640) + `preview.gif` (356 KB) |

## Auditoria visual dos PNGs

Todos os PNGs gerados em `docs/assets/` foram abertos e inspecionados visualmente:
- **Defeito encontrado e corrigido 1:** `@import` no final de `visto.css` era ignorado pelo navegador; corrigido carregando `/css/visto-app.css` explicitamente no `<head>`.
- **Defeito encontrado e corrigido 2:** painel de contato do Inbox estava vazio na 1ª captura porque `inbox-contato.js` lia `window.Visto` antes de `visto.js` carregar; corrigido resolvendo `window.Visto` na invocação.
- **Defeito encontrado e corrigido 3:** seções com `[data-rev]` na landing apareciam ocultas em capturas `fullPage` sem scroll; corrigido revelando `[data-rev]` no `scripts/screenshots.mjs`.

## Rubrica (0–10)

| Critério | Nota | Evidência |
|---|---:|---|
| Ciclo fechado & backend real | 9,5 | D1 + Drizzle + 8 rotas API + webhook HMAC-SHA256 + idempotência + CSV real |
| Segurança & guard sandbox | 9,5 | `APP_ENV=test` obrigatório, PBKDF2 100k, cookies httpOnly, rate limit, 0 segredos no git |
| Direção visual & 7 ajustes Gemini | 9,5 | Balões invertidos, badges soft-tint, rodapés padronizados, filtros 1 linha, eixo Y com folga, compositor com ícones/ghost, seção escura na landing |
| Código limpo | 10,0 | 0 arquivos > 300 linhas, 0 `any`, 0 `console.log`, 0 `TODO` |
| Testes & documentação | 9,5 | 9/9 Vitest + 9/9 Playwright + 3 READMEs + decisions + guia + preview.gif |
