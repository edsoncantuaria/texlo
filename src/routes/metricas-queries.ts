import { and, eq, gte } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { conversas, mensagens } from '../db/schema';
import type { AtendenteResumo, MetricaDiariaItem } from '../types';
import { serieDiariaDeMensagens } from '../whatsapp/metricas-reais';

export function diasDoPeriodo(periodo: '7d' | '30d'): number {
  return periodo === '30d' ? 30 : 7;
}

export async function carregarSerieDiaria(
  db: AppDb,
  usuarioId: string,
  dias: number,
): Promise<MetricaDiariaItem[]> {
  const inicio = new Date(Date.now() - (dias - 1) * 86_400_000).toISOString().slice(0, 10);
  const rows = await db
    .select({
      conversaId: mensagens.conversaId,
      direcao: mensagens.direcao,
      estado: mensagens.estado,
      criadaEm: mensagens.criadaEm,
    })
    .from(mensagens)
    .where(and(eq(mensagens.usuarioId, usuarioId), gte(mensagens.criadaEm, inicio)));
  return serieDiariaDeMensagens(rows, dias);
}

/** Mensagens enviadas por atendente responsável da conversa, no período. */
export async function carregarAtendentes(
  db: AppDb,
  usuarioId: string,
  dias: number,
): Promise<AtendenteResumo[]> {
  const inicio = new Date(Date.now() - (dias - 1) * 86_400_000).toISOString().slice(0, 10);
  const rows = await db
    .select({
      atendente: conversas.atendente,
      criadaEm: mensagens.criadaEm,
      direcao: mensagens.direcao,
    })
    .from(mensagens)
    .innerJoin(conversas, eq(conversas.id, mensagens.conversaId))
    .where(and(eq(mensagens.usuarioId, usuarioId), gte(mensagens.criadaEm, inicio)));
  const contagem = new Map<string, number>();
  for (const r of rows) {
    if (r.direcao !== 'saida') continue;
    contagem.set(r.atendente, (contagem.get(r.atendente) ?? 0) + 1);
  }
  return [...contagem.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([nome, respondidas]) => ({
      id: nome,
      nome,
      iniciais: nome.slice(0, 2).toUpperCase(),
      cargo: '',
      respondidas,
      tempoMedio: '—',
    }));
}
