# Texlo — Starter reutilizable de WhatsApp Cloud API

> [English](README.md) · [Português (Brasil)](README.pt-BR.md)

**Texlo** es una base de código para que un desarrollador construya sobre la **WhatsApp Cloud API (Meta)**: Cloudflare Workers, D1, Hono y Drizzle ORM, con webhook firmado, inbox con la ventana de 24h, plantillas, campañas con opt-in, automatizaciones y métricas ya escritos. La interfaz abre en inglés y está completa en portugués de Brasil y español.

![Página de inicio de Texlo](docs/assets/landing-desktop.png)

<p align="center"><img src="docs/assets/landing-mobile.png" alt="Página de inicio de Texlo en el móvil" width="260"></p>

## Identidad visual

Una mesa clara de mensajes: fondo `#F5F6FA`, superficies blancas, acento índigo `#312E81`, radio de 3px en los controles y 4px en los paneles. Fuentes autoalojadas (sin CDN): Libre Baskerville en los títulos, Source Sans 3 en la interfaz, IBM Plex Mono en ids y horas. La consola tiene barra superior horizontal, con la cuenta en el avatar, y barra inferior en el móvil. La landing muestra las cuatro etapas de un mensaje (enviado, entregado, leído, fallido) en una franja a todo el ancho, detenida con `prefers-reduced-motion`. Detalles en `docs/decisions.md` y `projeto.json` (en portugués).

Envía por la Cloud API oficial, recibe mensajes y estados por un webhook firmado (`X-Hub-Signature-256`) y recupera contraseñas por SMTP. Sin credenciales responde con un error: no simula envíos. Cada despliegue opera un solo número, y la primera cuenta creada es su dueña.

## Arquitectura y reutilización

| Capa | Dónde | Reutilízala para |
|---|---|---|
| Cliente de la Cloud API (`WhatsAppProvider`) | `src/whatsapp/meta-client.ts` | Enviar desde cualquier Worker |
| Webhook firmado e idempotencia | `src/whatsapp/webhook.ts`, `src/whatsapp/webhook-meta.ts` | Recibir mensajes y estados |
| Reglas puras (ventana de 24h, plantillas, campañas, automatizaciones) | `src/whatsapp/` | Tus propias rutas o bots |
| Esquema | `src/db/schema.ts`, `schema.sql` | Contactos, conversaciones, mensajes, eventos |
| Acceso, sesiones y auditoría | `src/auth.ts`, `src/auditoria.ts` | Proteger la consola |
| Textos de la interfaz (en, pt-BR, es) | `src/i18n/` | Tu redacción |
| Marca y tema | `public/css/texlo-base.css`, `src/views/layout.ts` | Hacerlo tuyo |

## Inicio rápido

```bash
npm ci
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev
```

La tabla de variables, las credenciales de Meta y el despliegue paso a paso están en el [README en inglés](README.md#configuration).

## Validación

```bash
npx playwright install chromium
npm run check
```

Licencia [MIT](LICENSE).