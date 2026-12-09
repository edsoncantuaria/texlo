# Visto — Reusable WhatsApp Cloud API Starter

![Node 24](https://img.shields.io/badge/Node-24-0B6FA4)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0B6FA4)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-0B6FA4)
![License MIT](https://img.shields.io/badge/License-MIT-1B2432)

> [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md)

**Visto** is a reusable **WhatsApp Cloud API (Meta)** starter built on Cloudflare Workers, D1, Hono, and Drizzle ORM. Every outbound message tracks its visible delivery lifecycle (`✓` sent → `✓✓` delivered → `✓✓` blue read), backed by a strict sandbox guard (`APP_ENV=test`), signed webhooks, 24-hour window enforcement, templates, opt-in campaigns, and automations.

![Visto interactive preview](docs/assets/preview.gif)

## What it is

- Complete full-stack starter in **TypeScript (strict)** with 11 views, D1 persistence, PBKDF2-SHA256 authentication, and zero runtime CDN dependencies.
- Official **WhatsApp Cloud API** architecture (`MetaProvider` targeting `graph.facebook.com/v21.0`) paired with a deterministic `SimuladorProvider` for safe local testing (`+55 (11) 90000-0000`).
- Demo dataset for fictional **Pizzaria Forno Alto** (01–09 Dec 2026: 12,480 sent · 12,231 delivered · 9,847 read · 6,214 replied).

## What it is not

- Does **not** use unofficial WhatsApp Web scraping or QR-code hacks.
- Does **not** send real WhatsApp messages in sandbox mode (`APP_ENV=test` guard blocks production operations).
- Does **not** allow broadcasts without explicit contact opt-in and an approved Meta template.

## Quickstart

```bash
npm install
npm run db:migrate:local
npm run seed
npm run dev
```

Expected output:
```text
Seed local concluído (Pizzaria Forno Alto — dados de demonstração).
Ready on http://127.0.0.1:8789
```

Demo login (never shown in the UI): `mariana@fornoalto.exemplo` / `visto-demo`.

## Features

- **4-step Meta Onboarding (`/conectar`):** App ID, masked access token, number verification, and live test message to the simulated number.
- **3-column Inbox (`/inbox`) & Deep View (`/conversa/:id`):** single-line status filters, 24h window bar (`scaleX` discrete 60s updates), quick replies (`/`), internal notes, icon composer + ghost send button, text/template/media/buttons/list payloads.
- **Meta Templates (`/templates`):** approval filters, live preview modal with sequential `{{1}}` validation, rejected template resubmission, and sync.
- **Opt-in Campaigns (`/campanhas`):** opt-in contact filtering, demo cost estimate, scheduling, and modal-confirmed cancellation.
- **Automations (`/automacoes`):** node flow (trigger → condition → response → human handoff), quick replies CRUD, and out-of-hours responder.
- **Metrics (`/metricas`):** period selector (`01–09 dez`, `7d`, `30d`), Y-axis headroom chart, campaign/agent tables, and real CSV export (`/api/metricas/export.csv`).
- **Settings & Webhook Monitor (`/configuracoes`):** masked token reveal/copy/regenerate, HMAC-SHA256 webhook verification, payload inspection, idempotent replay, and locked production section.
- **System States (`/estados`) & Custom 404 (`/404`):** all 9 interactive UI states including `VISTO-NET-503` retry.

## What it validates

| Rule | Automated test |
|---|---|
| Environment guard blocks `production` / unset `APP_ENV` | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| HMAC-SHA256 webhook signature & timestamp tolerance | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| Webhook idempotency (reprocessing does not duplicate) | [test/e2e/visto.spec.ts](test/e2e/visto.spec.ts) |
| 24h window enforcement (free text blocked after expiry) | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) & [test/e2e/visto.spec.ts](test/e2e/visto.spec.ts) |
| Template snake_case + sequential `{{n}}` validation | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| Campaign opt-in filter & approved template requirement | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| Automation trigger, out-of-hours, and human handoff | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| Inbox tick rule & daily metrics totals | [test/unit/whatsapp.test.ts](test/unit/whatsapp.test.ts) |
| 0 console/page/network errors & 0 overflow (1440 & 390) | [test/e2e/visto.spec.ts](test/e2e/visto.spec.ts) |

## Screenshots

| Landing | Inbox | Metrics |
|---|---|---|
| ![Landing](docs/assets/landing-desktop.png) | ![Inbox](docs/assets/inbox-desktop.png) | ![Metrics](docs/assets/metricas-desktop.png) |

## Requirements & How to test

- Node.js 24+, npm, Playwright Chromium.
- Run the exact CI suite locally:

```bash
npm run check
```

## Decisions & Reuse

- Architecture & visual decisions: [docs/decisions.md](docs/decisions.md)
- Audit rubric & numbers: [docs/revisao.md](docs/revisao.md)
- Reuse guide: [docs/guia-reaproveitamento.md](docs/guia-reaproveitamento.md)

## Roadmap

- [x] Full local sandbox with D1, auth, inbox, templates, campaigns, automations, metrics, and webhook monitor
- [x] 7 final visual refinements from the design gate (inverted bubbles, soft-tint chips, single-line filters, Y-axis headroom, icon composer, dark landing band)
- [ ] Configure real Meta Business test credentials (`wrangler secret put`)
- [ ] Define final commercial plan pricing in `config/planos.json`
- [ ] Production deployment to Cloudflare Workers

## Contributing, License & Privacy

See [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and [LICENSE](LICENSE) (MIT). All seeded names, phone numbers, tokens (`EAAB_exemplo…9f2c`), and URLs are fictional demo data; no real personal data is stored or transmitted.
