import { asc, eq } from 'drizzle-orm';
import type { AppDb } from '../db/client';
import { contatos, conversas, mensagens } from '../db/schema';
import { calcularJanela24h } from '../whatsapp/janela';
import { derivarPreviaConversa } from '../whatsapp/metricas';

export async function carregarConversasCompletas(db: AppDb, usuarioId: string) {
  const convRows = await db.select().from(conversas).where(eq(conversas.usuarioId, usuarioId));
  const contRows = await db.select().from(contatos).where(eq(contatos.usuarioId, usuarioId));
  const msgRows = await db
    .select()
    .from(mensagens)
    .where(eq(mensagens.usuarioId, usuarioId))
    .orderBy(asc(mensagens.criadaEm));

  const contMap = new Map(contRows.map((ct) => [ct.id, ct]));
  const msgMap = new Map<string, typeof msgRows>();
  for (const m of msgRows) {
    const arr = msgMap.get(m.conversaId) ?? [];
    arr.push(m);
    msgMap.set(m.conversaId, arr);
  }

  return convRows.map((cv) => {
    const ct = contMap.get(cv.contatoId);
    const msgs = msgMap.get(cv.id) ?? [];
    const janela = calcularJanela24h(cv.janelaExpiraEm);
    const previa = derivarPreviaConversa(msgs);
    let tags: string[] = [];
    let notas: string[] = [];
    try {
      tags = JSON.parse(ct?.tagsJson ?? '[]') as string[];
      notas = JSON.parse(ct?.notasJson ?? '[]') as string[];
    } catch {
      // ignora JSON malformado
    }
    return {
      id: cv.id,
      contatoId: cv.contatoId,
      contato: ct?.nome ?? 'Contato',
      iniciais: ct?.iniciais ?? 'CT',
      telefone: ct?.telefone ?? '',
      optIn: ct?.optIn === 1,
      status: cv.status,
      atendente: cv.atendente,
      janelaAberta: janela.aberta,
      janelaRestante: janela.aberta ? janela.label : '00h00',
      janelaMinutos: janela.minutosRestantes,
      janelaPct: janela.percentual,
      janelaUrgente: janela.urgente,
      tags,
      notas,
      previa,
      mensagens: msgs.map((m) => {
        let meta: { botoes?: string[]; midia?: string; autor?: string } = {};
        try {
          meta = JSON.parse(m.metaJson) as typeof meta;
        } catch {
          // ignora
        }
        return {
          id: m.id,
          de: m.direcao === 'entrada' ? 'cliente' : m.direcao === 'nota' ? 'nota' : 'minha',
          tipo: m.tipo,
          texto: m.corpo,
          hora: m.horaLabel,
          estado: m.estado,
          teste: m.modoTeste === 1,
          botoes: meta.botoes,
          midia: meta.midia,
          autor: meta.autor,
        };
      }),
    };
  });
}
