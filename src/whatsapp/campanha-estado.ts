import { and, countDistinct, eq, gt } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { campanhaDestinatarios, campanhas, contatos, conversas, mensagens } from '../db/schema';

/** Recalcula os contadores da campanha a partir do estado real de cada destinatário. */
export async function recalcularCampanha(db: AppDb, campanhaId: string): Promise<void> {
  const dest = await db
    .select({ status: campanhaDestinatarios.status })
    .from(campanhaDestinatarios)
    .where(eq(campanhaDestinatarios.campanhaId, campanhaId));
  const contar = (...estados: string[]) => dest.filter((d) => estados.includes(d.status)).length;

  // Uma consulta só: o D1 limita o número de consultas por invocação do Worker.
  const respostas = await db
    .select({ n: countDistinct(campanhaDestinatarios.contatoId) })
    .from(campanhaDestinatarios)
    .innerJoin(conversas, eq(conversas.contatoId, campanhaDestinatarios.contatoId))
    .innerJoin(mensagens, eq(mensagens.conversaId, conversas.id))
    .where(
      and(
        eq(campanhaDestinatarios.campanhaId, campanhaId),
        eq(mensagens.direcao, 'entrada'),
        gt(mensagens.criadaEm, campanhaDestinatarios.enviadoEm),
      ),
    );

  await db
    .update(campanhas)
    .set({
      enviadas: contar('enviada', 'entregue', 'lida'),
      entregues: contar('entregue', 'lida'),
      lidas: contar('lida'),
      respondidas: respostas[0]?.n ?? 0,
    })
    .where(eq(campanhas.id, campanhaId));
}

export async function recalcularCampanhasDoContato(db: AppDb, contatoId: string): Promise<void> {
  const rows = await db
    .select({ campanhaId: campanhaDestinatarios.campanhaId })
    .from(campanhaDestinatarios)
    .where(eq(campanhaDestinatarios.contatoId, contatoId));
  for (const id of new Set(rows.map((r) => r.campanhaId))) await recalcularCampanha(db, id);
}

export async function contatoPorTelefone(db: AppDb, usuarioId: string, telefone: string) {
  const digitos = telefone.replace(/\D/g, '');
  const todos = await db.select().from(contatos).where(eq(contatos.usuarioId, usuarioId));
  return todos.find((c) => c.telefone.replace(/\D/g, '') === digitos);
}
