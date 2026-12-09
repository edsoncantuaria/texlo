# Visto — Starter reutilizable de WhatsApp Cloud API

> [English](README.md) · [Português (Brasil)](README.pt-BR.md)

**Visto** es un starter reutilizable de la **WhatsApp Cloud API (Meta)** construido con Cloudflare Workers, D1, Hono, Drizzle ORM y TypeScript (strict). Opera en modo sandbox (`APP_ENV=test`) con simulador determinista, inbox de 3 columnas, ventana de 24h, plantillas, campañas con opt-in, automatizaciones, métricas con exportación CSV y webhooks firmados con HMAC-SHA256.

## Inicio rápido

```bash
npm install
npm run db:migrate:local
npm run seed
npm run dev
```

## Validación

```bash
npm run check
```

Licencia [MIT](LICENSE). Todos los datos del seed son ficticios (Pizzaria Forno Alto).
