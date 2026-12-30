import { and, asc, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { createId, loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { automacoes, configuracoes, respostasRapidas } from '../db/schema';
import type { Env } from '../types';
import { parseHoraParaMinutos } from '../whatsapp/automacoes';
import { registrarAuditoria } from '../auditoria';

export const automacaoRoutes = new Hono<{ Bindings: Env }>();

automacaoRoutes.get('/api/automacoes', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const auts = await db
    .select()
    .from(automacoes)
    .where(eq(automacoes.usuarioId, user.id))
    .orderBy(asc(automacoes.ordem));
  const rrs = await db
    .select()
    .from(respostasRapidas)
    .where(eq(respostasRapidas.usuarioId, user.id))
    .orderBy(desc(respostasRapidas.criadaEm));
  const cfg = await loadConfiguracao(db, user.id, c.env);

  return c.json({
    ok: true,
    automacoes: auts.map((a) => ({
      id: a.id,
      nome: a.nome,
      gatilho: a.gatilho,
      condicao: a.condicao,
      resposta: a.resposta,
      transferirHumano: a.transferirHumano === 1,
      atendenteDestino: a.atendenteDestino,
      ativa: a.ativa === 1,
      ordem: a.ordem,
    })),
    respostasRapidas: rrs,
    foraHorario: {
      ativo: cfg.foraHorarioAtivo,
      inicio: cfg.foraHorarioInicio,
      fim: cfg.foraHorarioFim,
      mensagem: cfg.foraHorarioMsg,
    },
  });
});

automacaoRoutes.post('/api/automacoes', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const body = (await c.req.json().catch(() => ({}))) as {
    nome?: string;
    gatilho?: string;
    condicao?: string;
    resposta?: string;
    transferirHumano?: boolean;
    atendenteDestino?: string;
  };

  if (!body.nome?.trim() || !body.gatilho?.trim() || !body.resposta?.trim()) {
    return c.json({ ok: false, erro: t('api.aut_campos') }, 400);
  }

  const id = createId('aut');
  await db.insert(automacoes).values({
    id,
    usuarioId: user.id,
    nome: body.nome.trim(),
    gatilho: body.gatilho.trim(),
    condicao: (body.condicao ?? 'Conversa na janela de 24h').trim(),
    resposta: body.resposta.trim(),
    transferirHumano: body.transferirHumano === false ? 0 : 1,
    atendenteDestino: (body.atendenteDestino ?? user.nome).trim(),
    ativa: 1,
    ordem: 10,
    criadaEm: new Date().toISOString(),
  });
  await registrarAuditoria(db, user.id, 'automacao.criada', `Automação ${body.nome} criada`);
  return c.json({ ok: true, id }, 201);
});

automacaoRoutes.patch('/api/automacoes/:id', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as {
    ativa?: boolean;
    nome?: string;
    gatilho?: string;
    resposta?: string;
  };
  const updates: Partial<typeof automacoes.$inferInsert> = {};
  if (typeof body.ativa === 'boolean') updates.ativa = body.ativa ? 1 : 0;
  if (body.nome?.trim()) updates.nome = body.nome.trim();
  if (body.gatilho?.trim()) updates.gatilho = body.gatilho.trim();
  if (body.resposta?.trim()) updates.resposta = body.resposta.trim();

  await db
    .update(automacoes)
    .set(updates)
    .where(and(eq(automacoes.id, id), eq(automacoes.usuarioId, user.id)));
  return c.json({ ok: true });
});

automacaoRoutes.delete('/api/automacoes/:id', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const id = c.req.param('id');
  await db.delete(automacoes).where(and(eq(automacoes.id, id), eq(automacoes.usuarioId, user.id)));
  return c.json({ ok: true });
});

automacaoRoutes.post('/api/respostas-rapidas', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const body = (await c.req.json().catch(() => ({}))) as {
    atalho?: string;
    titulo?: string;
    texto?: string;
  };
  const rawAtalho = (body.atalho ?? '').trim();
  const atalho = rawAtalho.startsWith('/') ? rawAtalho : `/${rawAtalho}`;
  const titulo = (body.titulo ?? '').trim();
  const texto = (body.texto ?? '').trim();

  if (atalho.length < 2 || !titulo || !texto) {
    return c.json({ ok: false, erro: t('api.rr_campos') }, 400);
  }

  const id = createId('rr');
  await db.insert(respostasRapidas).values({
    id,
    usuarioId: user.id,
    atalho,
    titulo,
    texto,
    criadaEm: new Date().toISOString(),
  });
  return c.json({ ok: true, id, atalho, titulo, texto }, 201);
});

automacaoRoutes.delete('/api/respostas-rapidas/:id', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const id = c.req.param('id');
  await db
    .delete(respostasRapidas)
    .where(and(eq(respostasRapidas.id, id), eq(respostasRapidas.usuarioId, user.id)));
  return c.json({ ok: true });
});

automacaoRoutes.put('/api/fora-horario', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const body = (await c.req.json().catch(() => ({}))) as {
    ativo?: boolean;
    inicio?: string;
    fim?: string;
    mensagem?: string;
  };

  if (body.inicio && parseHoraParaMinutos(body.inicio) === null) {
    return c.json({ ok: false, erro: t('api.hora_inicio') }, 400);
  }
  if (body.fim && parseHoraParaMinutos(body.fim) === null) {
    return c.json({ ok: false, erro: t('api.hora_fim') }, 400);
  }

  const updates: Partial<typeof configuracoes.$inferInsert> = {
    atualizadoEm: new Date().toISOString(),
  };
  if (typeof body.ativo === 'boolean') updates.foraHorarioAtivo = body.ativo ? 1 : 0;
  if (body.inicio) updates.foraHorarioInicio = body.inicio.trim();
  if (body.fim) updates.foraHorarioFim = body.fim.trim();
  if (body.mensagem?.trim()) updates.foraHorarioMsg = body.mensagem.trim();

  await db.update(configuracoes).set(updates).where(eq(configuracoes.usuarioId, user.id));
  return c.json({ ok: true });
});
