import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { createId, loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { contatos, conversas, mensagens, templates } from '../db/schema';
import type { Env, MensagemTipo } from '../types';
import { exigirModoTesteOuRegistrar } from '../whatsapp/guard';
import { validarEnvioNaJanela } from '../whatsapp/janela';
import { criarWhatsAppProvider } from '../whatsapp/meta-client';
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
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const lista = await carregarConversasCompletas(db, user.id);
  return c.json({ ok: true, conversas: lista });
});

inboxRoutes.post('/api/conversas/:id/mensagens', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const convId = c.req.param('id');
  const conv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!conv) return c.json({ ok: false, erro: 'Conversa não encontrada.' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as {
    tipo?: MensagemTipo;
    texto?: string;
    templateId?: string;
    variaveis?: string[];
    midia?: string;
    botoes?: string[];
  };
  const tipo: MensagemTipo = body.tipo ?? 'texto';
  const nowIso = new Date().toISOString();

  if (tipo === 'nota') {
    const texto = (body.texto ?? '').trim();
    if (!texto || texto.length > 2000) {
      return c.json({ ok: false, erro: 'A nota interna deve ter entre 1 e 2000 caracteres.' }, 400);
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
      modoTeste: 0,
      criadaEm: nowIso,
    });
    return c.json({ ok: true, id }, 201);
  }

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Envio de mensagem na conversa',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const janelaVal = validarEnvioNaJanela(tipo, conv.janelaExpiraEm);
  if (!janelaVal.ok) {
    return c.json({ ok: false, code: 'VISTO-JANELA-24H', erro: janelaVal.erro }, 422);
  }

  let corpoFinal = (body.texto ?? '').trim();
  let templateNome: string | undefined;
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
      return c.json({ ok: false, erro: 'Selecione um template aprovado pela Meta.' }, 400);
    }
    const vars = body.variaveis ?? (JSON.parse(tpl.exemplosJson) as string[]);
    const preenchido = preencherVariaveisTemplate(tpl.corpo, vars);
    if (!preenchido.ok) return c.json({ ok: false, erro: preenchido.erro }, 400);
    corpoFinal = preenchido.texto;
    templateNome = tpl.nome;
  } else if (!corpoFinal || corpoFinal.length > 4096) {
    return c.json({ ok: false, erro: 'A mensagem deve ter entre 1 e 4096 caracteres.' }, 400);
  }

  if (tipo === 'midia' && body.midia) meta.midia = body.midia;
  if ((tipo === 'botoes' || tipo === 'lista') && body.botoes?.length) {
    meta.botoes = body.botoes.slice(0, 3);
  }

  const provider = criarWhatsAppProvider({
    phoneNumberId: c.env.META_PHONE_NUMBER_ID,
    accessToken: c.env.META_ACCESS_TOKEN,
    numeroSimulado: cfg.numeroSimulado,
  });
  const envio = await provider.enviar({
    para: cfg.numeroSimulado,
    tipo,
    corpo: corpoFinal,
    templateNome,
  });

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
    wabaMessageId: envio.wabaMessageId,
    horaLabel: horaAgora(),
    modoTeste: 1,
    criadaEm: nowIso,
  });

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

inboxRoutes.patch('/api/mensagens/:id/estado', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as { estado?: string };
  if (!['enviada', 'entregue', 'lida', 'falha'].includes(body.estado ?? '')) {
    return c.json({ ok: false, erro: 'Estado inválido.' }, 400);
  }
  await db
    .update(mensagens)
    .set({ estado: body.estado! })
    .where(and(eq(mensagens.id, id), eq(mensagens.usuarioId, user.id)));
  return c.json({ ok: true });
});

inboxRoutes.patch('/api/conversas/:id', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as {
    status?: string;
    atendente?: string;
    expirarJanela?: boolean;
  };
  const updates: Partial<typeof conversas.$inferInsert> = {
    atualizadaEm: new Date().toISOString(),
  };
  if (body.status && ['aberta', 'aguardando', 'resolvida'].includes(body.status)) {
    updates.status = body.status;
  }
  if (body.atendente?.trim()) updates.atendente = body.atendente.trim();
  if (body.expirarJanela && (c.env.APP_ENV ?? '') === 'test') {
    updates.janelaExpiraEm = new Date(Date.now() - 60_000).toISOString();
    updates.janelaRestanteLabel = '00h00';
    updates.janelaPct = 0;
    updates.janelaUrgente = 1;
  }
  await db
    .update(conversas)
    .set(updates)
    .where(and(eq(conversas.id, id), eq(conversas.usuarioId, user.id)));
  return c.json({ ok: true });
});

inboxRoutes.post('/api/conversas/:id/notas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const convId = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as { texto?: string };
  const texto = (body.texto ?? '').trim();
  if (!texto) return c.json({ ok: false, erro: 'Digite o texto da nota.' }, 400);

  const cv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!cv) return c.json({ ok: false, erro: 'Conversa não encontrada.' }, 404);
  const ct = (await db.select().from(contatos).where(eq(contatos.id, cv.contatoId)).limit(1))[0];
  if (!ct) return c.json({ ok: false, erro: 'Contato não encontrado.' }, 404);

  const notas = JSON.parse(ct.notasJson) as string[];
  notas.push(texto);
  await db
    .update(contatos)
    .set({ notasJson: JSON.stringify(notas) })
    .where(eq(contatos.id, ct.id));
  return c.json({ ok: true, notas }, 201);
});

inboxRoutes.delete('/api/conversas/:id/notas/:idx', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const convId = c.req.param('id');
  const idx = Number(c.req.param('idx'));
  const cv = (
    await db
      .select()
      .from(conversas)
      .where(and(eq(conversas.id, convId), eq(conversas.usuarioId, user.id)))
      .limit(1)
  )[0];
  if (!cv) return c.json({ ok: false, erro: 'Conversa não encontrada.' }, 404);
  const ct = (await db.select().from(contatos).where(eq(contatos.id, cv.contatoId)).limit(1))[0];
  if (!ct) return c.json({ ok: false, erro: 'Contato não encontrado.' }, 404);

  const notas = JSON.parse(ct.notasJson) as string[];
  if (idx >= 0 && idx < notas.length) notas.splice(idx, 1);
  await db
    .update(contatos)
    .set({ notasJson: JSON.stringify(notas) })
    .where(eq(contatos.id, ct.id));
  return c.json({ ok: true, notas });
});
