import { and, asc, eq, inArray } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { campanhaDestinatarios, campanhas, templates } from '../db/schema';
import type { Env } from '../types';
import { recalcularCampanha } from './campanha-estado';
import { interpretarAgendamento } from './campanhas';
import type { WhatsAppProvider } from './meta-client';
import { obterProvider } from './provider';

/** Limite de envios por execução, para respeitar o teto de subrequisições do Workers. */
export const LOTE_MAXIMO = 40;

export async function dispararLote(
  db: AppDb,
  provider: WhatsAppProvider,
  campanhaId: string,
): Promise<void> {
  const camp = (await db.select().from(campanhas).where(eq(campanhas.id, campanhaId)).limit(1))[0];
  if (!camp) return;
  const tpl = (
    await db
      .select()
      .from(templates)
      .where(and(eq(templates.usuarioId, camp.usuarioId), eq(templates.nome, camp.templateNome)))
      .limit(1)
  )[0];

  // Condicional: uma campanha cancelada ou já concluída não volta a disparar.
  const ativa = await db
    .update(campanhas)
    .set({ status: 'enviando' })
    .where(and(eq(campanhas.id, camp.id), inArray(campanhas.status, ['agendada', 'enviando'])))
    .returning({ id: campanhas.id });
  if (!ativa[0]) return;
  const pendentes = await db
    .select()
    .from(campanhaDestinatarios)
    .where(
      and(
        eq(campanhaDestinatarios.campanhaId, camp.id),
        eq(campanhaDestinatarios.status, 'pendente'),
      ),
    )
    .orderBy(asc(campanhaDestinatarios.id))
    .limit(LOTE_MAXIMO);

  for (const dest of pendentes) {
    // Reserva o destinatário antes de enviar: cron e disparo manual nunca repetem a mensagem.
    const reservado = await db
      .update(campanhaDestinatarios)
      .set({ status: 'enviando' })
      .where(
        and(eq(campanhaDestinatarios.id, dest.id), eq(campanhaDestinatarios.status, 'pendente')),
      )
      .returning({ id: campanhaDestinatarios.id });
    if (!reservado[0]) continue;
    const envio =
      tpl && tpl.status === 'aprovado'
        ? await provider.enviar({
            para: dest.telefone,
            tipo: 'template',
            corpo: tpl.corpo,
            templateNome: tpl.nome,
            templateIdioma: tpl.idioma,
          })
        : { ok: false, wabaMessageId: '', estadoInicial: 'falha' as const };
    await db
      .update(campanhaDestinatarios)
      .set({
        status: envio.ok ? 'enviada' : 'falha',
        wabaMessageId: envio.wabaMessageId || null,
        enviadoEm: new Date().toISOString(),
      })
      .where(eq(campanhaDestinatarios.id, dest.id));
  }

  const restantes = await db
    .select({ id: campanhaDestinatarios.id })
    .from(campanhaDestinatarios)
    .where(
      and(
        eq(campanhaDestinatarios.campanhaId, camp.id),
        eq(campanhaDestinatarios.status, 'pendente'),
      ),
    )
    .limit(1);
  await recalcularCampanha(db, camp.id);
  if (restantes.length === 0) {
    await db.update(campanhas).set({ status: 'concluida' }).where(eq(campanhas.id, camp.id));
  }
}

/** Executado pelo cron: despacha campanhas vencidas e continua as que ainda têm pendentes. */
export async function despacharCampanhasVencidas(env: Env, db: AppDb): Promise<number> {
  const candidatas = await db
    .select()
    .from(campanhas)
    .where(inArray(campanhas.status, ['agendada', 'enviando']));
  const agora = Date.now();
  let despachadas = 0;
  for (const camp of candidatas) {
    const quando = interpretarAgendamento(camp.agendadaPara);
    if (camp.status === 'agendada' && (!quando || quando.getTime() > agora)) continue;
    try {
      const provider = await obterProvider(env, db, camp.usuarioId);
      await dispararLote(db, provider, camp.id);
      despachadas += 1;
    } catch (err) {
      console.error(`[texlo] campanha ${camp.id} não despachada:`, err);
    }
  }
  return despachadas;
}
