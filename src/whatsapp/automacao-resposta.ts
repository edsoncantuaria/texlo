import { and, eq } from 'drizzle-orm';
import { createId } from '../auth';
import type { AppDb } from '../db/client';
import { automacoes, configuracoes, conversas, mensagens } from '../db/schema';
import { avaliarMensagemAutomacao } from './automacoes';
import { contatoPorTelefone } from './campanha-estado';
import type { WhatsAppProvider } from './meta-client';
import type { WebhookPayloadEntrada } from './webhook';

function horaEmBrasilia(agora: Date): string {
  return agora.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Aplica as regras de automação / fora de horário à mensagem recebida e envia a resposta pela Meta. */
export async function responderAutomaticamente(
  db: AppDb,
  provider: WhatsAppProvider,
  usuarioId: string,
  evento: WebhookPayloadEntrada,
  agora: Date = new Date(),
): Promise<boolean> {
  if (evento.event !== 'messages.inbound' || !evento.from || !evento.text) return false;
  const contato = await contatoPorTelefone(db, usuarioId, evento.from);
  if (!contato) return false;
  const conv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.usuarioId, usuarioId), eq(conversas.contatoId, contato.id)))
      .limit(1)
  )[0];
  if (!conv) return false;

  const cfg = (
    await db.select().from(configuracoes).where(eq(configuracoes.usuarioId, usuarioId)).limit(1)
  )[0];
  const regras = await db.select().from(automacoes).where(eq(automacoes.usuarioId, usuarioId));

  const res = avaliarMensagemAutomacao({
    textoEntrada: evento.text,
    horaAtualHHMM: horaEmBrasilia(agora),
    foraHorario: {
      ativo: cfg?.foraHorarioAtivo === 1,
      inicio: cfg?.foraHorarioInicio ?? '08:00',
      fim: cfg?.foraHorarioFim ?? '18:00',
      mensagem: cfg?.foraHorarioMsg ?? '',
    },
    regras: regras.map((r) => ({
      id: r.id,
      nome: r.nome,
      gatilho: r.gatilho,
      condicao: r.condicao,
      resposta: r.resposta,
      transferirHumano: r.transferirHumano === 1,
      atendenteDestino: r.atendenteDestino,
      ativa: r.ativa === 1,
      ordem: r.ordem,
    })),
  });
  if (!res.acionada || !res.respostaTexto) return false;

  const envio = await provider.enviar({
    para: contato.telefone,
    tipo: 'texto',
    corpo: res.respostaTexto,
  });
  const nowIso = agora.toISOString();
  await db.insert(mensagens).values({
    id: createId('msg'),
    conversaId: conv.id,
    usuarioId,
    direcao: 'saida',
    tipo: 'texto',
    corpo: res.respostaTexto,
    metaJson: JSON.stringify({ automacao: res.regraNome ?? 'fora_horario', erro: envio.erro }),
    estado: envio.estadoInicial,
    wabaMessageId: envio.wabaMessageId || null,
    horaLabel: horaEmBrasilia(agora),
    criadaEm: nowIso,
  });
  await db
    .update(conversas)
    .set({
      status: res.novoStatusConversa ?? conv.status,
      atendente: res.atendenteDestino ?? conv.atendente,
      atualizadaEm: nowIso,
    })
    .where(eq(conversas.id, conv.id));
  return true;
}
