# Visto — Reusable WhatsApp Cloud API Starter

![Node 24](https://img.shields.io/badge/Node-24-0B6FA4)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0B6FA4)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-0B6FA4)
![License MIT](https://img.shields.io/badge/License-MIT-1B2432)

> [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md)

**Visto** is a **WhatsApp Cloud API (Meta)** console on Cloudflare Workers, D1, Hono and Drizzle ORM: inbox with the 24-hour window, message templates, opt-in campaigns, keyword automations and delivery metrics. The interface is in Brazilian Portuguese.

![Visto preview](docs/assets/preview.gif)

## What it does

- Sends text, template, button and list messages through the official Cloud API.
- Receives messages and delivery statuses (sent, delivered, read, failed) through a webhook that requires a valid `X-Hub-Signature-256`.
- Submits templates to Meta and keeps their approval status in sync.
- Sends campaigns only to contacts with recorded opt-in, using approved templates without variables. A cron job dispatches scheduled campaigns every 5 minutes, up to 40 recipients per run.
- Resets passwords by e-mail (SMTP) with a single-use link valid for 30 minutes.

## Limits

- One deployment operates **one** WhatsApp number. The first account created owns it and its data. Other accounts (`ALLOW_SIGNUP=true`) get an empty, isolated workspace and cannot send: there is no shared team inbox across logins.
- Sending media is not supported. Incoming media appears as a notice to open it in the WhatsApp app.
- A contact appears when they first write to your number, **without** opt-in. Record the opt-in in the contact panel once they authorize it. There is no contact import.
- There is no billing or payment processing.

## Requirements

Node.js 24+, a Cloudflare account, a Meta developer account with a WhatsApp Business number, and an SMTP provider.

## Configuration

All values are Worker environment variables. Locally: `cp .env.example .dev.vars`. In production: `npx wrangler secret put NAME`.

| Variable | Required | What it is |
|---|---|---|
| `APP_URL` | yes | Public URL of the deployment, e.g. the `workers.dev` URL. Used in e-mail links and the webhook callback. |
| `ALLOW_SIGNUP` | no | `true` allows accounts beyond the first one. |
| `META_APP_ID`, `META_APP_SECRET` | yes | Meta app credentials. The secret validates webhook signatures. |
| `META_WABA_ID` | yes | WhatsApp Business Account ID. |
| `META_PHONE_NUMBER_ID` | yes | ID of the sending number (not the phone number itself). |
| `META_ACCESS_TOKEN` | yes | Permanent system-user token. |
| `META_WEBHOOK_VERIFY_TOKEN` | yes | A random string you choose, e.g. `openssl rand -hex 32`. |
| `META_GRAPH_BASE_URL` | no | Overrides `https://graph.facebook.com/v21.0`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | yes | SMTP server and sender. Cloudflare blocks port 25; use 587 or 465. |
| `SMTP_USER`, `SMTP_PASS` | if your server authenticates | SMTP login (`AUTH LOGIN`). |
| `SMTP_SECURE` | no | `tls`, `starttls` or `none`. Default: `tls` on 465, `starttls` otherwise. |

Without Meta credentials the app refuses to send and says which variables are missing. Without SMTP, password recovery returns an error. Nothing is simulated.

### Getting the Meta credentials

1. At [developers.facebook.com](https://developers.facebook.com/apps) create an app of type **Business** and add the **WhatsApp** product.
2. **App settings → Basic**: copy the App ID (`META_APP_ID`) and App Secret (`META_APP_SECRET`).
3. **WhatsApp → API Setup**: add and verify your business number, then copy the Phone number ID (`META_PHONE_NUMBER_ID`) and the WhatsApp Business Account ID (`META_WABA_ID`).
4. In [Business Settings](https://business.facebook.com/settings) → **Users → System users**, create an admin system user, assign it the app and the WhatsApp account, and generate a token with `whatsapp_business_messaging` and `whatsapp_business_management` (`META_ACCESS_TOKEN`).
5. After deploying, go to **WhatsApp → Configuration**: set the callback URL to `APP_URL/webhooks/whatsapp`, the verify token to your `META_WEBHOOK_VERIFY_TOKEN`, and subscribe to `messages` and `message_template_status_update`.
6. Subscribe the app to your WhatsApp account (needed to receive events from real numbers):

   ```bash
   curl -X POST "https://graph.facebook.com/v21.0/$META_WABA_ID/subscribed_apps" \
     -H "Authorization: Bearer $META_ACCESS_TOKEN"
   ```

7. Switch the app to **Live** mode.

## Deploy

```bash
npm ci
npx wrangler login
npx wrangler d1 create visto-db
```

Copy the printed id into `wrangler.jsonc`, inside `d1_databases[0]`, as `"database_id": "<id>"`. Then:

```bash
npx wrangler d1 execute visto-db --remote --file=schema.sql
npx wrangler deploy

npx wrangler secret put APP_URL
npx wrangler secret put META_APP_ID
npx wrangler secret put META_APP_SECRET
npx wrangler secret put META_WABA_ID
npx wrangler secret put META_PHONE_NUMBER_ID
npx wrangler secret put META_ACCESS_TOKEN
npx wrangler secret put META_WEBHOOK_VERIFY_TOKEN
npx wrangler secret put SMTP_HOST
npx wrangler secret put SMTP_PORT
npx wrangler secret put SMTP_FROM
npx wrangler secret put SMTP_USER
npx wrangler secret put SMTP_PASS
```

**Immediately** open `APP_URL/cadastro` and create the first account: it owns the number. Then go to `/conectar`, verify the number, send a test message, and finish the webhook setup (step 5 above).

## Local development

```bash
npm ci
cp .env.example .dev.vars   # fill in the values
npm run db:migrate:local
npm run dev                 # http://127.0.0.1:8789
```

Optional sample data (local database only, **erases** what is there). You choose the login; there is no default one:

```bash
SEED_EMAIL=<your e-mail> SEED_PASSWORD=<8+ characters> npm run seed
```

## Tests

```bash
npx playwright install chromium
npm run check
```

`npm test` runs unit tests and integration tests on a local D1. `npm run test:e2e` runs the real Worker against test doubles of the Graph API and an SMTP server that exist only under `test/`.

## Screenshots

| Landing | Inbox | Metrics |
|---|---|---|
| ![Landing](docs/assets/landing-desktop.png) | ![Inbox](docs/assets/inbox-desktop.png) | ![Metrics](docs/assets/metricas-desktop.png) |

## More

- [Decisions](docs/decisions.md) · [Reuse guide](docs/guia-reaproveitamento.md) · [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [License](LICENSE) (MIT)
