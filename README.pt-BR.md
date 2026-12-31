# Texlo — Starter reutilizável da WhatsApp Cloud API

> [English](README.md) · [Español](README.es.md)

O **Texlo** é uma base de código para desenvolvedor construir sobre a **WhatsApp Cloud API (Meta)**: Cloudflare Workers, D1, Hono e Drizzle ORM, com webhook assinado, inbox com a janela de 24h, templates, campanhas com opt-in, automações por palavra-chave e métricas de entrega já escritos. Clone, configure as variáveis de ambiente e desenvolva o seu produto em cima.

![Landing do Texlo](docs/assets/landing-desktop.png)

<p align="center"><img src="docs/assets/landing-mobile.png" alt="Landing do Texlo no celular" width="260"></p>

## Identidade visual

Uma mesa clara de mensagens: fundo `#F5F6FA`, superfícies brancas, acento anil `#312E81`, raio de 3px nos controles e 4px nos painéis. Fontes auto-hospedadas (sem CDN): Libre Baskerville nos títulos, Source Sans 3 na interface, IBM Plex Mono em ids e horários. O console tem barra superior horizontal, com a conta no avatar, e barra inferior no celular. A landing mostra as quatro etapas de uma mensagem (enviada, entregue, lida, falhou) numa faixa em largura total, que fica parada com `prefers-reduced-motion`. Detalhes em `docs/decisions.md` e `projeto.json`.

A interface abre em inglês e tem português (Brasil) e espanhol completos, escolhidos pelas bandeiras.

## O que faz

- Envia texto, template, botões e lista pela Cloud API oficial.
- Recebe mensagens e estados de entrega (enviada, entregue, lida, falhou) por um webhook que exige `X-Hub-Signature-256` válida.
- Submete templates à Meta e mantém o status de aprovação sincronizado.
- Dispara campanhas só para contatos com opt-in registrado, com templates aprovados sem variáveis. Um cron despacha as agendadas a cada 5 minutos, até 40 destinatários por execução.
- Redefine senha por e-mail (SMTP), com link de uso único válido por 30 minutos.

## Limites

- Cada deploy opera **um** número de WhatsApp. A primeira conta criada é a dona dele e dos dados. Outras contas (`ALLOW_SIGNUP=true`) ganham um espaço vazio e isolado e não enviam: não há inbox de equipe compartilhado entre logins.
- Envio de mídia não é suportado. Mídia recebida aparece como aviso para abrir no app do WhatsApp.
- O contato surge quando escreve para o seu número, **sem** opt-in. Registre o opt-in no painel do contato quando ele autorizar. Não há importação de contatos.
- Não há cobrança nem processamento de pagamento.

## Arquitetura e reaproveitamento

| Camada | Onde | Reaproveite para |
|---|---|---|
| Cliente da Cloud API (`WhatsAppProvider`) | `src/whatsapp/meta-client.ts` | Enviar de qualquer Worker |
| Webhook assinado e idempotência | `src/whatsapp/webhook.ts`, `src/whatsapp/webhook-meta.ts` | Receber mensagens e estados |
| Regras puras (janela de 24h, templates, campanhas, automações) | `src/whatsapp/` | Suas próprias rotas ou bots |
| Schema | `src/db/schema.ts`, `schema.sql` | Contatos, conversas, mensagens, eventos |
| Acesso, sessões e auditoria | `src/auth.ts`, `src/auditoria.ts` | Proteger o console |
| Marca e tema | `public/css/texlo-base.css`, `src/views/layout.ts` | Deixar com a sua cara |
| Textos da interface (en, pt-BR, es) | `src/i18n/` | Sua redação |

Mais no [guia de reaproveitamento](docs/guia-reaproveitamento.md).

## Requisitos

Node.js 24+, conta Cloudflare, conta de desenvolvedor Meta com um número do WhatsApp Business e um provedor SMTP.

## Configuração

Tudo é variável de ambiente do Worker. No local: `cp .env.example .dev.vars`. Em produção: `npx wrangler secret put NOME`.

| Variável | Obrigatória | O que é |
|---|---|---|
| `APP_URL` | sim | URL pública do deploy (por exemplo, a URL `workers.dev`). Usada nos links de e-mail e no callback do webhook. |
| `ALLOW_SIGNUP` | não | `true` libera contas além da primeira. |
| `META_APP_ID`, `META_APP_SECRET` | sim | Credenciais do app Meta. O segredo valida a assinatura do webhook. |
| `META_WABA_ID` | sim | ID da conta do WhatsApp Business. |
| `META_PHONE_NUMBER_ID` | sim | ID do número remetente (não é o telefone). |
| `META_ACCESS_TOKEN` | sim | Token permanente de usuário do sistema. |
| `META_WEBHOOK_VERIFY_TOKEN` | sim | Texto aleatório escolhido por você, ex.: `openssl rand -hex 32`. |
| `META_GRAPH_BASE_URL` | não | Substitui `https://graph.facebook.com/v21.0`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | sim | Servidor SMTP e remetente. A Cloudflare bloqueia a porta 25; use 587 ou 465. |
| `SMTP_USER`, `SMTP_PASS` | se o servidor autentica | Login SMTP (`AUTH LOGIN`). |
| `SMTP_SECURE` | não | `tls`, `starttls` ou `none`. Padrão: `tls` na 465, `starttls` nas demais. |

Sem credenciais da Meta o app recusa o envio e diz quais variáveis faltam. Sem SMTP, a recuperação de senha responde com erro. Nada é simulado.

### Como obter as credenciais da Meta

1. Em [developers.facebook.com](https://developers.facebook.com/apps), crie um app do tipo **Empresa** e adicione o produto **WhatsApp**.
2. **Configurações do app → Básico**: copie o App ID (`META_APP_ID`) e a Chave secreta (`META_APP_SECRET`).
3. **WhatsApp → Configuração da API**: adicione e verifique o número da empresa e copie o ID do número (`META_PHONE_NUMBER_ID`) e o ID da conta do WhatsApp Business (`META_WABA_ID`).
4. Nas [Configurações do negócio](https://business.facebook.com/settings) → **Usuários → Usuários do sistema**, crie um usuário administrador, atribua o app e a conta do WhatsApp e gere um token com `whatsapp_business_messaging` e `whatsapp_business_management` (`META_ACCESS_TOKEN`).
5. Depois do deploy, em **WhatsApp → Configuração**: informe a URL de callback `APP_URL/webhooks/whatsapp`, o token de verificação igual ao seu `META_WEBHOOK_VERIFY_TOKEN` e assine `messages` e `message_template_status_update`.
6. Inscreva o app na sua conta do WhatsApp (necessário para receber eventos de números reais):

   ```bash
   curl -X POST "https://graph.facebook.com/v21.0/$META_WABA_ID/subscribed_apps" \
     -H "Authorization: Bearer $META_ACCESS_TOKEN"
   ```

7. Coloque o app em modo **Ativo** (Live).

## Deploy

```bash
npm ci
npx wrangler login
npx wrangler d1 create texlo-db
```

Cole o id impresso no `wrangler.jsonc`, dentro de `d1_databases[0]`, como `"database_id": "<id>"`. Depois:

```bash
npx wrangler d1 execute texlo-db --remote --file=schema.sql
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

Abra **imediamente** `APP_URL/cadastro` e crie a primeira conta: ela é a dona do número. Em seguida, em `/conectar`, verifique o número, envie uma mensagem de teste e conclua o webhook (passo 5 acima).

## Desenvolvimento local

```bash
npm ci
cp .env.example .dev.vars   # preencha os valores
npm run db:migrate:local
npm run dev                 # http://127.0.0.1:8789
```

Dados de exemplo opcionais (só no banco local, **apaga** o que houver). Você escolhe o login; não existe um padrão:

```bash
SEED_EMAIL=<seu e-mail> SEED_PASSWORD=<8+ caracteres> npm run seed
```

## Testes

```bash
npx playwright install chromium
npm run check
```

`npm test` roda os testes unitários e os de integração sobre um D1 local. `npm run test:e2e` roda o Worker real contra dublês da Graph API e de um servidor SMTP que só existem em `test/`.

## Mais

- [Decisões](docs/decisions.md) · [Guia de reaproveitamento](docs/guia-reaproveitamento.md) · [Changelog](CHANGELOG.md)
- [Contribuindo](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Licença](LICENSE) (MIT)