import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { DEMO_USUARIO_ID, loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { webhookEvents } from '../db/schema';
import type { Env } from '../types';
import { exigirModoTesteOuRegistrar } from '../whatsapp/guard';
import {
  processarEventoWebhook,
  verificarAssinaturaWebhook,
  type WebhookPayloadEntrada,
} from '../whatsapp/webhook';

export const webhookRoutes = new Hono<{ Bindings: Env }>();

webhookRoutes.get('/webhooks/whatsapp', (c) => {
  const mode = c.req.query('hub.mode');
  const token = c.req.query('hub.verify_token');
  const challenge = c.req.query('hub.challenge') ?? '';
  const expected = c.env.META_WEBHOOK_VERIFY_TOKEN ?? 'visto_verify_exemplo';

  if (mode === 'subscribe' && token === expected) {
    return c.text(challenge, 200);
  }
  return c.json({ ok: false, erro: 'Verificação do webhook recusada.' }, 403);
});

webhookRoutes.post('/webhooks/whatsapp', async (c) => {
  const db = createDb(c.env.DB);
  const payloadBruto = await c.req.text();
  let parsed: WebhookPayloadEntrada;
  try {
    parsed = JSON.parse(payloadBruto) as WebhookPayloadEntrada;
  } catch {
    return c.json({ ok: false, erro: 'Payload JSON inválido.' }, 400);
  }

  const segredo = c.env.META_WEBHOOK_SECRET ?? null;
  const sig = c.req.header('x-hub-signature-256') ?? null;
  const ts = c.req.header('x-visto-timestamp') ?? null;
  const verif = await verificarAssinaturaWebhook({
    payloadBruto,
    assinaturaHeader: sig,
    segredo,
    isSimuladorLocal: Boolean(parsed.simulacao) && (c.env.APP_ENV ?? '') === 'test',
    timestampHeader: ts,
  });

  if (!verif.ok) {
    return c.json({ ok: false, erro: verif.motivo ?? 'Assinatura inválida.' }, 401);
  }

  const user = await resolveUsuario(c, db);
  const usuarioId = user?.id ?? DEMO_USUARIO_ID;
  const res = await processarEventoWebhook(db, usuarioId, parsed);
  return c.json({ ok: true, ...res }, res.statusHttp as 200);
});

webhookRoutes.get('/api/webhooks', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const lista = await db
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.usuarioId, user.id))
    .orderBy(desc(webhookEvents.criadoEm))
    .limit(50);

  return c.json({ ok: true, eventos: lista });
});

webhookRoutes.post('/api/webhooks/testar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Teste de entrega do webhook',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const res = await processarEventoWebhook(
    db,
    user.id,
    {
      id: `ping_${Date.now()}`,
      event: 'messages.status',
      status: 'read',
      message_id: 'wamid.exemplo.conv-1.1',
      simulacao: true,
    },
    { origem: 'Simulador Visto' },
  );

  return c.json({ ok: true, ...res });
});

webhookRoutes.post('/api/webhooks/:id/reenviar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Reenvio de evento do webhook',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const id = c.req.param('id');
  const rows = await db
    .select()
    .from(webhookEvents)
    .where(and(eq(webhookEvents.id, id), eq(webhookEvents.usuarioId, user.id)))
    .limit(1);
  const evt = rows[0];
  if (!evt) return c.json({ ok: false, erro: 'Evento não encontrado.' }, 404);

  const payload = JSON.parse(evt.payloadJson) as WebhookPayloadEntrada;
  const res = await processarEventoWebhook(db, user.id, payload, { reprocessarEventoId: evt.id });
  return c.json({ ok: true, ...res });
});
