import { and, eq } from 'drizzle-orm';
import { createId, gerarIniciais } from '../auth';
import type { AppDb } from '../db/client';
import {
  campanhaDestinatarios,
  contatos,
  conversas,
  mensagens,
  templates,
  usuarios,
} from '../db/schema';
import type { MensagemEstado } from '../types';
import {
  contatoPorTelefone,
  recalcularCampanha,
  recalcularCampanhasDoContato,
} from './campanha-estado';
import { novaJanela24h } from './janela';
import type { WebhookPayloadEntrada } from './webhook';

const ORDEM_ESTADO: Record<string, number> = { enviada: 0, entregue: 1, lida: 2 };

export function horaAtualLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function mapStatusMeta(status?: string): MensagemEstado {
  if (status === 'read') return 'lida';
  if (status === 'delivered') return 'entregue';
  if (status === 'failed') return 'falha';
  return 'enviada';
}

/** O estado só avança (enviada → entregue → lida); falha é sempre registrada. */
export function proximoEstado(atual: string, novo: MensagemEstado): MensagemEstado | null {
  if (novo === 'falha') return atual === 'falha' ? null : 'falha';
  if (atual === 'falha') return null;
  return (ORDEM_ESTADO[novo] ?? 0) > (ORDEM_ESTADO[atual] ?? 0) ? novo : null;
}

async function aplicarStatusMensagem(
  db: AppDb,
  usuarioId: string,
  payload: WebhookPayloadEntrada,
): Promise<string> {
  const wamid = payload.message_id ?? '';
  const novoEstado = mapStatusMeta(payload.status);
  const msg = (
    await db
      .select()
      .from(mensagens)
      .where(and(eq(mensagens.usuarioId, usuarioId), eq(mensagens.wabaMessageId, wamid)))
      .limit(1)
  )[0];
  let estado: MensagemEstado | null = null;
  if (msg) {
    estado = proximoEstado(msg.estado, novoEstado);
    if (estado) {
      const meta = JSON.parse(msg.metaJson) as Record<string, unknown>;
      if (estado === 'falha' && payload.motivo) meta.erro = payload.motivo;
      await db
        .update(mensagens)
        .set({ estado, metaJson: JSON.stringify(meta) })
        .where(eq(mensagens.id, msg.id));
    }
  }

  const dest = (
    await db
      .select()
      .from(campanhaDestinatarios)
      .where(eq(campanhaDestinatarios.wabaMessageId, wamid))
      .limit(1)
  )[0];
  if (dest) {
    const proximoDest = proximoEstado(
      dest.status === 'pendente' ? 'enviada' : dest.status,
      novoEstado,
    );
    if (proximoDest) {
      await db
        .update(campanhaDestinatarios)
        .set({ status: proximoDest })
        .where(eq(campanhaDestinatarios.id, dest.id));
    }
    await recalcularCampanha(db, dest.campanhaId);
  }
  if (!msg && !dest) return `Mensagem ${wamid} não encontrada neste workspace; status ignorado.`;
  return estado
    ? `Estado da mensagem ${wamid} atualizado para ${estado}.`
    : `Estado da mensagem ${wamid} sem alteração.`;
}

async function aplicarMensagemRecebida(
  db: AppDb,
  usuarioId: string,
  payload: WebhookPayloadEntrada,
  nowIso: string,
): Promise<string> {
  const telefone = `+${(payload.from ?? '').replace(/\D/g, '')}`;
  const dono = (await db.select().from(usuarios).where(eq(usuarios.id, usuarioId)).limit(1))[0];
  const atendente = dono?.nome ?? 'Equipe';

  let contatoId = (await contatoPorTelefone(db, usuarioId, telefone))?.id;
  if (!contatoId) {
    contatoId = createId('ct');
    const nome = payload.name?.trim() || `Contato ${telefone.slice(-4)}`;
    await db.insert(contatos).values({
      id: contatoId,
      usuarioId,
      nome,
      iniciais: gerarIniciais(nome),
      telefone,
      // Escrever para o número não autoriza campanhas: o opt-in é registrado pela equipe.
      optIn: 0,
      tagsJson: '["Inbound"]',
      notasJson: '[]',
      atendente,
      criadoEm: nowIso,
    });
  }

  const existente = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.usuarioId, usuarioId), eq(conversas.contatoId, contatoId)))
      .limit(1)
  )[0];
  const janela = novaJanela24h();
  let conversaId = existente?.id;
  if (!conversaId) {
    conversaId = createId('conv');
    await db.insert(conversas).values({
      id: conversaId,
      usuarioId,
      contatoId,
      status: 'aberta',
      atendente,
      ...janela,
      atualizadaEm: nowIso,
    });
  } else {
    await db
      .update(conversas)
      .set({
        status: existente?.status === 'resolvida' ? 'aberta' : existente?.status,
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
    corpo: payload.text ?? '',
    metaJson: '{}',
    estado: 'lida',
    wabaMessageId: payload.message_id ?? createId('wamid'),
    horaLabel: horaAtualLabel(),
    criadaEm: nowIso,
  });
  await recalcularCampanhasDoContato(db, contatoId);
  return `Mensagem de entrada registrada na conversa ${conversaId} (janela de 24h renovada).`;
}

export async function aplicarEfeitoWebhook(
  db: AppDb,
  usuarioId: string,
  payload: WebhookPayloadEntrada,
  nowIso: string,
): Promise<string> {
  if (payload.event === 'messages.status' && payload.message_id) {
    return aplicarStatusMensagem(db, usuarioId, payload);
  }

  if (payload.event === 'template.status_update' && payload.template && payload.status) {
    await db
      .update(templates)
      .set({ status: payload.status, motivoRejeicao: payload.motivo ?? null })
      .where(and(eq(templates.usuarioId, usuarioId), eq(templates.nome, payload.template)));
    return `Template ${payload.template} atualizado para ${payload.status}.`;
  }

  if (payload.event === 'messages.inbound' && payload.from && payload.text) {
    return aplicarMensagemRecebida(db, usuarioId, payload, nowIso);
  }

  return 'Evento registrado.';
}
