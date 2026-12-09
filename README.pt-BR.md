# Visto — Starter reutilizável da WhatsApp Cloud API

> [English](README.md) · [Español](README.es.md)

O **Visto** é um starter completo e reutilizável da **WhatsApp Cloud API (Meta)** em Cloudflare Workers + D1 + Hono + Drizzle ORM + TypeScript (strict). Cada mensagem exibe seu ciclo de entrega (`✓` enviada → `✓✓` entregue → `✓✓` azul lida), protegido por um guard rígido de ambiente (`APP_ENV=test`).

![Preview interativo do Visto](docs/assets/preview.gif)

## O que é / O que não é

- **O que é:** console multiatendente com onboarding Meta em 4 passos, inbox em 3 colunas com janela de 24h, templates com prévia ao vivo, campanhas com opt-in obrigatório, motor de automações, métricas com seletor de período + CSV e monitor de webhooks com HMAC-SHA256 e idempotência.
- **O que não é:** não usa API não oficial/scraping de WhatsApp Web, não envia mensagens reais em modo teste e não dispara campanhas sem opt-in.

## Início rápido

```bash
npm install
npm run db:migrate:local
npm run seed
npm run dev
```

Saída esperada:
```text
Seed local concluído (Pizzaria Forno Alto — dados de demonstração).
Ready on http://127.0.0.1:8789
```

Credenciais demo (nunca exibidas na interface): `mariana@fornoalto.exemplo` / `visto-demo`.

## Como testar (mesmo comando do CI)

```bash
npm run check
```

## Documentação

- Decisões técnicas e de design: [docs/decisions.md](docs/decisions.md)
- Revisão e rubrica com números reais: [docs/revisao.md](docs/revisao.md)
- Guia de reaproveitamento: [docs/guia-reaproveitamento.md](docs/guia-reaproveitamento.md)

## Licença e privacidade

Licença [MIT](LICENSE) · Autor: Edson Cantuária. Todos os dados do seed (Pizzaria Forno Alto, telefones e tokens `EAAB_exemplo…9f2c`) são fictícios.
