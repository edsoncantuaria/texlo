import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { registrarAuditoria } from '../auditoria';
import { createId, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { contatos, conversas, mensagens, templates } from '../db/schema';
import type { Env, MensagemTipo } from '../types';
import { validarEnvioNaJanela } from '../whatsapp/janela';
import { obterProvider } from '../whatsapp/provider';
import { preencherVariaveisTemplate } from '../whatsapp/templates';
import { carregarConversasCompletas } from './inbox-queries';

export { carregarConversasCompletas } from './inbox-queries';

export const inboxRoutes = new Hono<{ Bindings: Env }>();

function horaAgora(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

inboxRoutes.get('/api/conversas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const lista = await carregarConversasCompletas(db, user.id);
  return c.json({ ok: true, conversas: lista });
});

inboxRoutes.post('/api/conversas/:id/mensagens', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const convId = c.req.param('id');
  const conv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!conv) return c.json({ ok: false, erro: t('api.conversa_404') }, 404);

  const body = (await c.req.json().catch(() => ({}))) as {
    tipo?: MensagemTipo;
    texto?: string;
    templateId?: string;
    variaveis?: string[];
    botoes?: string[];
  };
  const tipo: MensagemTipo = body.tipo ?? 'texto';
  const nowIso = new Date().toISOString();

  if (tipo === 'nota') {
    const texto = (body.texto ?? '').trim();
    if (!texto || texto.length > 2000) {
      return c.json({ ok: false, erro: t('api.nota_tamanho') }, 400);
    }
    const id = createId('msg');
    await db.insert(mensagens).values({
      id,
      conversaId: conv.id,
      usuarioId: user.id,
      direcao: 'nota',
      tipo: 'nota',
      corpo: texto,
      metaJson: JSON.stringify({ autor: user.nome }),
      estado: 'lida',
      horaLabel: horaAgora(),
      criadaEm: nowIso,
    });
    return c.json({ ok: true, id }, 201);
  }

  if (tipo === 'midia') {
    return c.json(
      {
        ok: false,
        code: 'TEXLO-MIDIA-NAO-SUPORTADA',
        erro: t('api.midia'),
      },
      422,
    );
  }

  const janelaVal = validarEnvioNaJanela(tipo, conv.janelaExpiraEm);
  if (!janelaVal.ok) {
    return c.json(
      { ok: false, code: 'TEXLO-JANELA-24H', erro: t(janelaVal.erro ?? 'api.janela') },
      422,
    );
  }

  let corpoFinal = (body.texto ?? '').trim();
  let templateNome: string | undefined;
  let templateIdioma: string | undefined;
  let variaveisEnvio: string[] | undefined;
  const meta: Record<string, unknown> = {};

  if (tipo === 'template') {
    const tpl = (
      await db
        .select()
        .from(templates)
        .where(and(eq(templates.id, body.templateId ?? ''), eq(templates.usuarioId, user.id)))
        .limit(1)
    )[0];
    if (!tpl || tpl.status !== 'aprovado') {
      return c.json({ ok: false, erro: t('api.tpl_escolha') }, 400);
    }
    const vars = body.variaveis ?? [];
    const preenchido = preencherVariaveisTemplate(tpl.corpo, vars);
    if (!preenchido.ok) {
      return c.json({ ok: false, erro: t('api.tpl_variaveis', { n: preenchido.total }) }, 400);
    }
    corpoFinal = preenchido.texto;
    templateNome = tpl.nome;
    templateIdioma = tpl.idioma;
    variaveisEnvio = vars;
  } else if (!corpoFinal || corpoFinal.length > 4096) {
    return c.json({ ok: false, erro: t('api.mensagem_tamanho') }, 400);
  }

  if (tipo === 'botoes' || tipo === 'lista') {
    const opcoes = (body.botoes ?? []).map((o) => o.trim()).filter(Boolean);
    if (opcoes.length === 0) {
      return c.json({ ok: false, erro: t('api.opcoes') }, 400);
    }
    meta.botoes = opcoes.slice(0, tipo === 'botoes' ? 3 : 10);
  }

  const contato = (
    await db.select().from(contatos).where(eq(contatos.id, conv.contatoId)).limit(1)
  )[0];
  if (!contato) return c.json({ ok: false, erro: t('api.contato_404') }, 404);

  const provider = await obterProvider(c.env, db, user.id);
  const envio = await provider.enviar({
    para: contato.telefone,
    tipo,
    corpo: corpoFinal,
    templateNome,
    templateIdioma,
    variaveis: variaveisEnvio,
    botoes: meta.botoes as string[] | undefined,
  });
  if (!envio.ok) meta.erro = envio.erro;

  const msgId = createId('msg');
  await db.insert(mensagens).values({
    id: msgId,
    conversaId: conv.id,
    usuarioId: user.id,
    direcao: 'saida',
    tipo,
    corpo: corpoFinal,
    metaJson: JSON.stringify(meta),
    estado: envio.estadoInicial,
    wabaMessageId: envio.wabaMessageId || null,
    horaLabel: horaAgora(),
    criadaEm: nowIso,
  });
  if (!envio.ok) {
    return c.json(
      {
        ok: false,
        id: msgId,
        code: 'TEXLO-META-ENVIO',
        erro: t('api.meta_envio', { detalhe: envio.erro ?? '' }),
      },
      502,
    );
  }

  if (conv.status === 'aguardando') {
    await db
      .update(conversas)
      .set({ status: 'aberta', atualizadaEm: nowIso })
      .where(eq(conversas.id, conv.id));
  }

  return c.json(
    { ok: true, id: msgId, estado: envio.estadoInicial, wabaMessageId: envio.wabaMessageId },
    201,
  );
});

inboxRoutes.patch('/api/contatos/:id/opt-in', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const body = (await c.req.json().catch(() => ({}))) as { optIn?: unknown };
  if (typeof body.optIn !== 'boolean') {
    return c.json({ ok: false, erro: t('api.optin_bool') }, 400);
  }
  const alterados = await db
    .update(contatos)
    .set({ optIn: body.optIn ? 1 : 0 })
    .where(and(eq(contatos.id, c.req.param('id')), eq(contatos.usuarioId, user.id)))
    .returning({ id: contatos.id });
  if (!alterados[0]) return c.json({ ok: false, erro: t('api.contato_404') }, 404);
  await registrarAuditoria(
    db,
    user.id,
    body.optIn ? 'contato.opt_in' : 'contato.opt_out',
    `Opt-in de campanhas alterado no contato ${alterados[0].id}`,
  );
  return c.json({ ok: true, optIn: body.optIn });
});

inboxRoutes.patch('/api/contatos/:id/foto', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const body = (await c.req.json().catch(() => ({}))) as { fotoUrl?: unknown };
  const fotoUrl = typeof body.fotoUrl === 'string' ? body.fotoUrl.trim() : null;
  if (
    fotoUrl === null ||
    fotoUrl.length > 360_000 ||
    (fotoUrl !== '' &&
      !/^https:\/\//.test(fotoUrl) &&
      !/^data:image\/(png|jpeg|webp);base64,/.test(fotoUrl))
  ) {
    return c.json({ ok: false, erro: t('api.foto_invalida') }, 400);
  }
  const alterados = await db
    .update(contatos)
    .set({ fotoUrl })
    .where(and(eq(contatos.id, c.req.param('id')), eq(contatos.usuarioId, user.id)))
    .returning({ id: contatos.id });
  if (!alterados[0]) return c.json({ ok: false, erro: t('api.contato_404') }, 404);
  return c.json({ ok: true, fotoUrl });
});

inboxRoutes.patch('/api/conversas/:id', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as {
    status?: string;
    atendente?: string;
  };
  const updates: Partial<typeof conversas.$inferInsert> = {
    atualizadaEm: new Date().toISOString(),
  };
  if (body.status && ['aberta', 'aguardando', 'resolvida'].includes(body.status)) {
    updates.status = body.status;
  }
  if (body.atendente?.trim()) updates.atendente = body.atendente.trim();
  await db
    .update(conversas)
    .set(updates)
    .where(and(eq(conversas.id, id), eq(conversas.usuarioId, user.id)));
  return c.json({ ok: true });
});

inboxRoutes.post('/api/conversas/:id/notas', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const convId = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as { texto?: string };
  const texto = (body.texto ?? '').trim();
  if (!texto) return c.json({ ok: false, erro: t('api.nota_vazia') }, 400);

  const cv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!cv) return c.json({ ok: false, erro: t('api.conversa_404') }, 404);
  const ct = (await db.select().from(contatos).where(eq(contatos.id, cv.contatoId)).limit(1))[0];
  if (!ct) return c.json({ ok: false, erro: t('api.contato_404') }, 404);

  const notas = JSON.parse(ct.notasJson) as string[];
  notas.push(texto);
  await db
    .update(contatos)
    .set({ notasJson: JSON.stringify(notas) })
    .where(eq(contatos.id, ct.id));
  return c.json({ ok: true, notas }, 201);
});

inboxRoutes.delete('/api/conversas/:id/notas/:idx', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const convId = c.req.param('id');
  const idx = Number(c.req.param('idx'));
  const cv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!cv) return c.json({ ok: false, erro: t('api.conversa_404') }, 404);
  const ct = (await db.select().from(contatos).where(eq(contatos.id, cv.contatoId)).limit(1))[0];
  if (!ct) return c.json({ ok: false, erro: t('api.contato_404') }, 404);

  const notas = JSON.parse(ct.notasJson) as string[];
  if (idx >= 0 && idx < notas.length) notas.splice(idx, 1);
  await db
    .update(contatos)
    .set({ notasJson: JSON.stringify(notas) })
    .where(eq(contatos.id, ct.id));
  return c.json({ ok: true, notas });
});
