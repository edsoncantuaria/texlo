import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { createId, loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { campanhaDestinatarios, campanhas, contatos, templates } from '../db/schema';
import type { Env } from '../types';
import {
  calcularCustoDemoCampanha,
  filtrarContatosOptIn,
  validarAgendamentoCampanha,
} from '../whatsapp/campanhas';
import { exigirModoTesteOuRegistrar, registrarAuditoria } from '../whatsapp/guard';

export const campanhaRoutes = new Hono<{ Bindings: Env }>();

campanhaRoutes.get('/api/campanhas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const lista = await db
    .select()
    .from(campanhas)
    .where(eq(campanhas.usuarioId, user.id))
    .orderBy(desc(campanhas.criadaEm));

  const cts = await db.select().from(contatos).where(eq(contatos.usuarioId, user.id));
  const optInCount = filtrarContatosOptIn(cts).length;

  return c.json({
    ok: true,
    optInCount,
    totalContatos: cts.length,
    campanhas: lista.map((camp) => ({
      id: camp.id,
      nome: camp.nome,
      template: camp.templateNome,
      lista: camp.listaNome,
      status: camp.status,
      data: camp.agendadaPara,
      destinatariosQtd: camp.destinatariosQtd,
      enviadas: camp.enviadas,
      entregues: camp.entregues,
      lidas: camp.lidas,
      respondidas: camp.respondidas,
    })),
  });
});

campanhaRoutes.post('/api/campanhas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Agendamento de campanha',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const body = (await c.req.json().catch(() => ({}))) as {
    nome?: string;
    templateNome?: string;
    listaNome?: string;
    destinatariosEstimados?: number;
    agendadaPara?: string;
    dispararAgora?: boolean;
  };

  const tplRows = await db
    .select()
    .from(templates)
    .where(and(eq(templates.usuarioId, user.id), eq(templates.nome, body.templateNome ?? '')))
    .limit(1);
  const tpl = tplRows[0];
  if (!tpl) return c.json({ ok: false, erro: 'Template não encontrado.' }, 404);

  const cts = await db.select().from(contatos).where(eq(contatos.usuarioId, user.id));
  const elegiveis = filtrarContatosOptIn(cts);
  const qtdDest = Math.max(
    elegiveis.length,
    Number(body.destinatariosEstimados ?? elegiveis.length),
  );

  const val = validarAgendamentoCampanha({
    nome: body.nome ?? '',
    templateStatus: tpl.status,
    destinatariosOptIn: elegiveis.length,
    agendadaPara: body.agendadaPara ?? '',
  });
  if (!val.ok) return c.json({ ok: false, erro: val.erro }, 400);

  const id = createId('camp');
  const nowIso = new Date().toISOString();
  const disparar = Boolean(body.dispararAgora);
  const entregues = disparar ? Math.max(1, Math.round(qtdDest * 0.98)) : 0;
  const lidas = disparar ? Math.round(entregues * 0.8) : 0;
  const respondidas = disparar ? Math.round(lidas * 0.22) : 0;

  await db.insert(campanhas).values({
    id,
    usuarioId: user.id,
    nome: body.nome!.trim(),
    templateNome: tpl.nome,
    listaNome: (body.listaNome ?? 'Clientes com opt-in').trim(),
    status: disparar ? 'concluida' : 'agendada',
    agendadaPara: body.agendadaPara!.trim(),
    destinatariosQtd: qtdDest,
    enviadas: disparar ? qtdDest : 0,
    entregues,
    lidas,
    respondidas,
    criadaEm: nowIso,
  });

  for (const ct of elegiveis) {
    await db.insert(campanhaDestinatarios).values({
      id: createId('cd'),
      campanhaId: id,
      contatoId: ct.id,
      telefone: ct.telefone,
      status: disparar ? 'enviada' : 'pendente',
      wabaMessageId: disparar ? `wamid.camp.${createId('m')}` : null,
      enviadoEm: disparar ? nowIso : null,
    });
  }

  const custo = calcularCustoDemoCampanha(qtdDest);
  await registrarAuditoria(db, user.id, 'campanha.criada', `Campanha ${body.nome} criada`, {
    destinatariosOptIn: elegiveis.length,
    custoDemo: custo.custoFormatado,
  });

  return c.json({ ok: true, id, status: disparar ? 'concluida' : 'agendada', custo }, 201);
});

campanhaRoutes.post('/api/campanhas/:id/cancelar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const id = c.req.param('id');
  const rows = await db
    .select()
    .from(campanhas)
    .where(and(eq(campanhas.id, id), eq(campanhas.usuarioId, user.id)))
    .limit(1);
  const camp = rows[0];
  if (!camp) return c.json({ ok: false, erro: 'Campanha não encontrada.' }, 404);
  if (camp.status !== 'agendada' && camp.status !== 'rascunho') {
    return c.json({ ok: false, erro: 'Somente campanhas agendadas podem ser canceladas.' }, 400);
  }

  await db.update(campanhas).set({ status: 'cancelada' }).where(eq(campanhas.id, camp.id));
  await registrarAuditoria(db, user.id, 'campanha.cancelada', `Campanha ${camp.nome} cancelada`);
  return c.json({ ok: true, status: 'cancelada' });
});
