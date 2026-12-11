import { eq } from 'drizzle-orm';
import { createId, timingSafeEqual } from '../auth';
import type { AppDb } from '../db/client';
import { webhookEvents } from '../db/schema';
import { aplicarEfeitoWebhook, horaAtualLabel } from './webhook-efeitos';

export async function assinarHmacSha256(payloadBruto: string, segredo: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(segredo),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadBruto));
  const hex = Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
  return `sha256=${hex}`;
}

export async function verificarAssinaturaWebhook(opts: {
  payloadBruto: string;
  assinaturaHeader: string | null;
  segredo: string | null;
}): Promise<{ ok: boolean; motivo?: string }> {
  const { payloadBruto, assinaturaHeader, segredo } = opts;
  if (!segredo || segredo.trim() === '') {
    return { ok: false, motivo: 'META_APP_SECRET não configurado.' };
  }
  if (!assinaturaHeader || !assinaturaHeader.startsWith('sha256=')) {
    return { ok: false, motivo: 'Cabeçalho X-Hub-Signature-256 ausente ou malformado.' };
  }
  const esperada = await assinarHmacSha256(payloadBruto, segredo.trim());
  if (!timingSafeEqual(assinaturaHeader.toLowerCase(), esperada)) {
    return { ok: false, motivo: 'Assinatura HMAC-SHA256 inválida.' };
  }
  return { ok: true };
}

export interface WebhookPayloadEntrada {
  id?: string;
  event: 'messages.inbound' | 'messages.status' | 'template.status_update';
  from?: string;
  name?: string;
  text?: string;
  message_id?: string;
  status?: 'sent' | 'delivered' | 'read' | 'failed' | 'aprovado' | 'pendente' | 'rejeitado';
  template?: string;
  motivo?: string;
}

export async function processarEventoWebhook(
  db: AppDb,
  usuarioId: string,
  payload: WebhookPayloadEntrada,
  opts: { origem?: string; reprocessarEventoId?: string } = {},
): Promise<{
  eventoId: string;
  duplicado: boolean;
  statusHttp: number;
  efeito: string;
}> {
  const externoId = payload.id ?? createId('ext');
  const idempKey = `${usuarioId}:${payload.event}:${externoId}`;

  if (!opts.reprocessarEventoId) {
    const existente = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.idempotencyKey, idempKey))
      .limit(1);
    if (existente[0]) {
      return {
        eventoId: existente[0].id,
        duplicado: true,
        statusHttp: 200,
        efeito: 'Evento já processado anteriormente (idempotente).',
      };
    }
  }

  const inicioMs = Date.now();
  const nowIso = new Date().toISOString();
  const efeito = await aplicarEfeitoWebhook(db, usuarioId, payload, nowIso);

  if (opts.reprocessarEventoId) {
    const rows = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.id, opts.reprocessarEventoId))
      .limit(1);
    const cur = rows[0];
    await db
      .update(webhookEvents)
      .set({
        statusHttp: 200,
        tentativas: (cur?.tentativas ?? 1) + 1,
        processadoEm: nowIso,
      })
      .where(eq(webhookEvents.id, opts.reprocessarEventoId));
    return { eventoId: opts.reprocessarEventoId, duplicado: false, statusHttp: 200, efeito };
  }

  const eventoId = createId('evt');
  const tipoLabel = payload.status ? `${payload.event} (${payload.status})` : payload.event;
  await db.insert(webhookEvents).values({
    id: eventoId,
    usuarioId,
    eventoExternoId: externoId,
    tipo: tipoLabel,
    origem: opts.origem ?? 'Meta Cloud API',
    payloadJson: JSON.stringify(payload),
    statusHttp: 200,
    tentativas: 1,
    latenciaMs: Date.now() - inicioMs,
    horaLabel: horaAtualLabel(),
    processadoEm: nowIso,
    idempotencyKey: idempKey,
    criadoEm: nowIso,
  });

  return { eventoId, duplicado: false, statusHttp: 200, efeito };
}
