# Visto — Starter reutilizable de WhatsApp Cloud API

> [English](README.md) · [Português (Brasil)](README.pt-BR.md)

**Visto** es una consola de la **WhatsApp Cloud API (Meta)** sobre Cloudflare Workers, D1, Hono y Drizzle ORM: inbox con la ventana de 24h, plantillas, campañas con opt-in, automatizaciones y métricas. La interfaz está en portugués de Brasil.

Envía por la Cloud API oficial, recibe mensajes y estados por un webhook firmado (`X-Hub-Signature-256`) y recupera contraseñas por SMTP. Sin credenciales responde con un error: no simula envíos. Cada despliegue opera un solo número, y la primera cuenta creada es su dueña.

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
