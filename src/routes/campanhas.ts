import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { createId, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { campanhaDestinatarios, campanhas, contatos, templates } from '../db/schema';
import type { Env } from '../types';
import { registrarAuditoria } from '../auditoria';
import { dispararLote } from '../whatsapp/campanha-envio';
import { filtrarContatosOptIn, validarAgendamentoCampanha } from '../whatsapp/campanhas';
import { obterProvider } from '../whatsapp/provider';
import { extrairVariaveisTemplate } from '../whatsapp/templates';

export const campanhaRoutes = new Hono<{ Bindings: Env }>();

campanhaRoutes.get('/api/campanhas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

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
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const body = (await c.req.json().catch(() => ({}))) as {
    nome?: string;
    templateNome?: string;
    listaNome?: string;
    agendadaPara?: string;
    dispararAgora?: boolean;
  };

  const tplRows = await db
    .select()
    .from(templates)
    .where(and(eq(templates.usuarioId, user.id), eq(templates.nome, body.templateNome ?? '')))
    .limit(1);
  const tpl = tplRows[0];
  if (!tpl) return c.json({ ok: false, erro: t('api.template_404') }, 404);

  const cts = await db.select().from(contatos).where(eq(contatos.usuarioId, user.id));
  const elegiveis = filtrarContatosOptIn(cts);
  if (extrairVariaveisTemplate(tpl.corpo).length > 0) {
    return c.json({ ok: false, erro: t('api.camp_sem_variaveis') }, 400);
  }

  const val = validarAgendamentoCampanha({
    nome: body.nome ?? '',
    templateStatus: tpl.status,
    destinatariosOptIn: elegiveis.length,
    agendadaPara: body.agendadaPara ?? '',
  });
  if (!val.ok) return c.json({ ok: false, erro: t(val.erro ?? 'api.camp_data') }, 400);

  const id = createId('camp');
  const nowIso = new Date().toISOString();
  const disparar = Boolean(body.dispararAgora);
  const provider = disparar ? await obterProvider(c.env, db, user.id) : null;

  await db.insert(campanhas).values({
    id,
    usuarioId: user.id,
    nome: body.nome!.trim(),
    templateNome: tpl.nome,
    listaNome: (body.listaNome ?? t('camp.padrao_lista')).trim(),
    status: 'agendada',
    agendadaPara: body.agendadaPara!.trim(),
    destinatariosQtd: elegiveis.length,
    enviadas: 0,
    entregues: 0,
    lidas: 0,
    respondidas: 0,
    criadaEm: nowIso,
  });

  const linhas = elegiveis.map((ct) => ({
    id: createId('cd'),
    campanhaId: id,
    contatoId: ct.id,
    telefone: ct.telefone,
    status: 'pendente',
  }));
  // O D1 aceita até 100 parâmetros por consulta; cada linha usa menos de 8.
  for (let i = 0; i < linhas.length; i += 12) {
    await db.insert(campanhaDestinatarios).values(linhas.slice(i, i + 12));
  }

  await registrarAuditoria(db, user.id, 'campanha.criada', `Campanha ${body.nome} criada`, {
    destinatariosOptIn: elegiveis.length,
  });

  if (provider) await dispararLote(db, provider, id);
  const status = (await db.select().from(campanhas).where(eq(campanhas.id, id)).limit(1))[0]
    ?.status;
  return c.json({ ok: true, id, status, agendadaPara: body.agendadaPara!.trim() }, 201);
});

campanhaRoutes.post('/api/campanhas/:id/cancelar', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const id = c.req.param('id');
  const rows = await db
    .select()
    .from(campanhas)
    .where(and(eq(campanhas.id, id), eq(campanhas.usuarioId, user.id)))
    .limit(1);
  const camp = rows[0];
  if (!camp) return c.json({ ok: false, erro: t('api.campanha_404') }, 404);
  if (camp.status !== 'agendada' && camp.status !== 'rascunho') {
    return c.json({ ok: false, erro: t('api.camp_cancelar') }, 400);
  }

  await db.update(campanhas).set({ status: 'cancelada' }).where(eq(campanhas.id, camp.id));
  await registrarAuditoria(db, user.id, 'campanha.cancelada', `Campanha ${camp.nome} cancelada`);
  return c.json({ ok: true, status: 'cancelada' });
});
