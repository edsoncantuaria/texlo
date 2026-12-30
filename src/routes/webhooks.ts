import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { resolveUsuario, timingSafeEqual } from '../auth';
import { createDb, type AppDb } from '../db/client';
import { webhookEvents } from '../db/schema';
import type { Env } from '../types';
import { variaveisMetaAusentes } from '../whatsapp/credenciais';
import { responderAutomaticamente } from '../whatsapp/automacao-resposta';
import { contaDonaDoNumero, obterProvider } from '../whatsapp/provider';
import {
  assinarHmacSha256,
  processarEventoWebhook,
  verificarAssinaturaWebhook,
  type WebhookPayloadEntrada,
} from '../whatsapp/webhook';
import { extrairEventosMeta } from '../whatsapp/webhook-meta';

export const webhookRoutes = new Hono<{ Bindings: Env }>();

async function tentarRespostaAutomatica(
  env: Env,
  db: AppDb,
  usuarioId: string,
  evento: WebhookPayloadEntrada,
): Promise<void> {
  try {
    await responderAutomaticamente(db, await obterProvider(env, db, usuarioId), usuarioId, evento);
  } catch (err) {
    console.error('[texlo] resposta automática falhou:', err);
  }
}

webhookRoutes.get('/webhooks/whatsapp', (c) => {
  const esperado = (c.env.META_WEBHOOK_VERIFY_TOKEN ?? '').trim();
  if (!esperado) {
    return c.json({ ok: false, erro: 'META_WEBHOOK_VERIFY_TOKEN não configurado.' }, 503);
  }
  const token = c.req.query('hub.verify_token') ?? '';
  if (c.req.query('hub.mode') === 'subscribe' && timingSafeEqual(token, esperado)) {
    return c.text(c.req.query('hub.challenge') ?? '', 200);
  }
  return c.json({ ok: false, erro: 'Verificação do webhook recusada.' }, 403);
});

webhookRoutes.post('/webhooks/whatsapp', async (c) => {
  const payloadBruto = await c.req.text();
  const verif = await verificarAssinaturaWebhook({
    payloadBruto,
    assinaturaHeader: c.req.header('x-hub-signature-256') ?? null,
    segredo: c.env.META_APP_SECRET ?? null,
  });
  if (!verif.ok) {
    const naoConfigurado = !(c.env.META_APP_SECRET ?? '').trim();
    return c.json(
      { ok: false, erro: verif.motivo ?? 'Assinatura inválida.' },
      naoConfigurado ? 503 : 401,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(payloadBruto);
  } catch {
    return c.json({ ok: false, erro: 'Payload JSON inválido.' }, 400);
  }

  const db = createDb(c.env.DB);
  const usuarioId = await contaDonaDoNumero(db);
  const esperadoPhoneId = (c.env.META_PHONE_NUMBER_ID ?? '').trim();
  let processados = 0;
  let ignorados = 0;
  for (const { phoneNumberId, evento } of extrairEventosMeta(parsed)) {
    const doNossoNumero = phoneNumberId === null || phoneNumberId === esperadoPhoneId;
    if (!usuarioId || !doNossoNumero) {
      ignorados += 1;
      continue;
    }
    const res = await processarEventoWebhook(db, usuarioId, evento);
    processados += 1;
    if (!res.duplicado && evento.event === 'messages.inbound') {
      await tentarRespostaAutomatica(c.env, db, usuarioId, evento);
    }
  }
  return c.json({ ok: true, processados, ignorados });
});

webhookRoutes.get('/api/webhooks', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const lista = await db
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.usuarioId, user.id))
    .orderBy(desc(webhookEvents.criadoEm))
    .limit(50);

  return c.json({ ok: true, eventos: lista });
});

webhookRoutes.post('/api/webhooks/testar', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const ausentes = variaveisMetaAusentes(c.env);
  if (ausentes.length > 0 || !(c.env.APP_URL ?? '').trim()) {
    return c.json(
      {
        ok: false,
        code: 'TEXLO-META-NAO-CONFIGURADA',
        erro: t('api.wh_configure', {
          lista: [...ausentes, ...((c.env.APP_URL ?? '').trim() ? [] : ['APP_URL'])].join(', '),
        }),
      },
      503,
    );
  }
  const amostra = JSON.stringify({ object: 'whatsapp_business_account', entry: [] });
  const assinatura = await assinarHmacSha256(amostra, c.env.META_APP_SECRET ?? '');
  const verif = await verificarAssinaturaWebhook({
    payloadBruto: amostra,
    assinaturaHeader: assinatura,
    segredo: c.env.META_APP_SECRET ?? null,
  });
  return c.json({
    ok: verif.ok,
    url: `${(c.env.APP_URL ?? '').replace(/\/$/, '')}/webhooks/whatsapp`,
    mensagem: t('api.wh_pronto'),
  });
});

webhookRoutes.post('/api/webhooks/:id/reenviar', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const id = c.req.param('id');
  const rows = await db
    .select()
    .from(webhookEvents)
    .where(and(eq(webhookEvents.id, id), eq(webhookEvents.usuarioId, user.id)))
    .limit(1);
  const evt = rows[0];
  if (!evt) return c.json({ ok: false, erro: t('api.evento_404') }, 404);

  const payload = JSON.parse(evt.payloadJson) as WebhookPayloadEntrada;
  const res = await processarEventoWebhook(db, user.id, payload, { reprocessarEventoId: evt.id });
  return c.json({ ok: true, ...res });
});
