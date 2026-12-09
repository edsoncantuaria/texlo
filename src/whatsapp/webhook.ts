import { and, eq } from 'drizzle-orm';
import { createId, gerarIniciais, timingSafeEqual } from '../auth';
import type { AppDb } from '../db/client';
import { contatos, conversas, mensagens, templates, webhookEvents } from '../db/schema';
import { novaJanela24h } from './janela';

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
  isSimuladorLocal?: boolean;
  timestampHeader?: string | null;
  agoraMs?: number;
}): Promise<{ ok: boolean; motivo?: string }> {
  const { payloadBruto, assinaturaHeader, segredo, isSimuladorLocal, timestampHeader } = opts;
  const agoraMs = opts.agoraMs ?? Date.now();

  if (timestampHeader) {
    const ts = Number(timestampHeader);
    if (!Number.isFinite(ts) || Math.abs(agoraMs - ts * 1000) > 5 * 60_000) {
      return { ok: false, motivo: 'Timestamp do webhook fora da tolerância de 5 minutos.' };
    }
  }

  if (!segredo || segredo.trim() === '') {
    if (isSimuladorLocal) return { ok: true };
    return { ok: false, motivo: 'Segredo de webhook não configurado.' };
  }

  if (!assinaturaHeader || !assinaturaHeader.startsWith('sha256=')) {
    return { ok: false, motivo: 'Cabeçalho X-Hub-Signature-256 ausente ou malformado.' };
  }

  const esperada = await assinarHmacSha256(payloadBruto, segredo);
  if (!timingSafeEqual(assinaturaHeader, esperada)) {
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
  simulacao?: boolean;
}

function mapStatusMeta(status?: string): 'enviada' | 'entregue' | 'lida' | 'falha' {
  if (status === 'read') return 'lida';
  if (status === 'delivered') return 'entregue';
  if (status === 'failed') return 'falha';
  return 'enviada';
}

function horaAtualLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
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

  const eventoId = `evt-${Math.floor(1000 + Math.random() * 9000)}`;
  const tipoLabel = payload.status ? `${payload.event} (${payload.status})` : payload.event;
  await db.insert(webhookEvents).values({
    id: eventoId,
    usuarioId,
    eventoExternoId: externoId,
    tipo: tipoLabel,
    origem: opts.origem ?? (payload.simulacao ? 'Simulador Visto' : 'Meta Cloud API'),
    payloadJson: JSON.stringify(payload),
    statusHttp: 200,
    tentativas: 1,
    latenciaMs: 68,
    horaLabel: horaAtualLabel(),
    processadoEm: nowIso,
    idempotencyKey: idempKey,
    criadoEm: nowIso,
  });

  return { eventoId, duplicado: false, statusHttp: 200, efeito };
}

async function aplicarEfeitoWebhook(
  db: AppDb,
  usuarioId: string,
  payload: WebhookPayloadEntrada,
  nowIso: string,
): Promise<string> {
  if (payload.event === 'messages.status' && payload.message_id) {
    const novoEstado = mapStatusMeta(payload.status);
    await db
      .update(mensagens)
      .set({ estado: novoEstado })
      .where(
        and(eq(mensagens.usuarioId, usuarioId), eq(mensagens.wabaMessageId, payload.message_id)),
      );
    return `Estado da mensagem ${payload.message_id} atualizado para ${novoEstado}.`;
  }

  if (payload.event === 'template.status_update' && payload.template && payload.status) {
    await db
      .update(templates)
      .set({ status: payload.status, motivoRejeicao: payload.motivo ?? null })
      .where(and(eq(templates.usuarioId, usuarioId), eq(templates.nome, payload.template)));
    return `Template ${payload.template} atualizado para ${payload.status}.`;
  }

  if (payload.event === 'messages.inbound' && payload.from && payload.text) {
    const existenteContato = await db
      .select()
      .from(contatos)
      .where(and(eq(contatos.usuarioId, usuarioId), eq(contatos.telefone, payload.from)))
      .limit(1);

    let contatoId = existenteContato[0]?.id;
    if (!contatoId) {
      contatoId = createId('ct');
      const nome = payload.name?.trim() || `Contato ${payload.from.slice(-4)}`;
      await db.insert(contatos).values({
        id: contatoId,
        usuarioId,
        nome,
        iniciais: gerarIniciais(nome),
        telefone: payload.from,
        optIn: 1,
        tagsJson: '["Inbound"]',
        notasJson: '[]',
        atendente: 'Mariana Lopes',
        criadoEm: nowIso,
      });
    }

    const existenteConv = await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.usuarioId, usuarioId), eq(conversas.contatoId, contatoId)))
      .limit(1);

    const janela = novaJanela24h();
    let conversaId = existenteConv[0]?.id;
    if (!conversaId) {
      conversaId = createId('conv');
      await db.insert(conversas).values({
        id: conversaId,
        usuarioId,
        contatoId,
        status: 'aberta',
        atendente: 'Mariana Lopes',
        ...janela,
        atualizadaEm: nowIso,
      });
    } else {
      await db
        .update(conversas)
        .set({
          status: existenteConv[0]?.status === 'resolvida' ? 'aberta' : existenteConv[0]?.status,
          ...janela,
          atualizadaEm: nowIso,
        })
        .where(eq(conversas.id, conversaId));
    }

    await db.insert(mensagens).values({
      id: createId('msg'),
      conversaId,
      usuarioId,
      direcao: 'entrada',
      tipo: 'texto',
      corpo: payload.text,
      metaJson: '{}',
      estado: 'lida',
      wabaMessageId: payload.message_id ?? createId('wamid'),
      horaLabel: horaAtualLabel(),
      modoTeste: payload.simulacao ? 1 : 0,
      criadaEm: nowIso,
    });
    return `Mensagem de entrada registrada na conversa ${conversaId} (janela de 24h renovada).`;
  }

  return 'Evento registrado.';
}
