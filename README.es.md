# Texlo — Starter reutilizable de WhatsApp Cloud API

> [English](README.md) · [Português (Brasil)](README.pt-BR.md)

**Texlo** es una base de código para que un desarrollador construya sobre la **WhatsApp Cloud API (Meta)**: Cloudflare Workers, D1, Hono y Drizzle ORM, con webhook firmado, inbox con la ventana de 24h, plantillas, campañas con opt-in, automatizaciones y métricas ya escritos. La interfaz está en portugués de Brasil.

![Vista previa de Texlo](docs/assets/preview.gif)

## Identidad visual

Campo azul petróleo `#0A4D73` como superficie dominante, hojas claras `#EAF4FA` con picado de sello (radio 3) y sellos para los estados — el fallo se vuelve un sello girado. Fuentes autoalojadas: Sora para display e interfaz, Space Mono para wamid, estado y código (sin CDN). La landing es un protocolo numerado con una demo interactiva del ciclo de un mensaje; en la consola, la navegación es un índice lateral sobre el campo. Detalles en `docs/decisions.md` y `projeto.json` (en portugués).

Envía por la Cloud API oficial, recibe mensajes y estados por un webhook firmado (`X-Hub-Signature-256`) y recupera contraseñas por SMTP. Sin credenciales responde con un error: no simula envíos. Cada despliegue opera un solo número, y la primera cuenta creada es su dueña.

## Arquitectura y reutilización

| Capa | Dónde | Reutilízala para |
|---|---|---|
| Cliente de la Cloud API (`WhatsAppProvider`) | `src/whatsapp/meta-client.ts` | Enviar desde cualquier Worker |
| Webhook firmado e idempotencia | `src/whatsapp/webhook.ts`, `src/whatsapp/webhook-meta.ts` | Recibir mensajes y estados |
| Reglas puras (ventana de 24h, plantillas, campañas, automatizaciones) | `src/whatsapp/` | Tus propias rutas o bots |
| Esquema | `src/db/schema.ts`, `schema.sql` | Contactos, conversaciones, mensajes, eventos |
| Acceso, sesiones y auditoría | `src/auth.ts`, `src/auditoria.ts` | Proteger la consola |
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