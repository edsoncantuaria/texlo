import { and, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { createId, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { templates } from '../db/schema';
import type { Env } from '../types';
import { registrarAuditoria } from '../whatsapp/guard';
import { validarTemplate } from '../whatsapp/templates';

export const templateRoutes = new Hono<{ Bindings: Env }>();

function dataHojeLabel(): string {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

templateRoutes.get('/api/templates', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const lista = await db
    .select()
    .from(templates)
    .where(eq(templates.usuarioId, user.id))
    .orderBy(desc(templates.criadoEm));

  return c.json({
    ok: true,
    templates: lista.map((t) => ({
      id: t.id,
      nome: t.nome,
      categoria: t.categoria,
      idioma: t.idioma,
      status: t.status,
      corpo: t.corpo,
      exemplos: JSON.parse(t.exemplosJson) as string[],
      motivo: t.motivoRejeicao,
      atualizado: t.atualizadoLabel,
    })),
  });
});

templateRoutes.post('/api/templates', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const body = (await c.req.json().catch(() => ({}))) as {
    nome?: string;
    categoria?: string;
    corpo?: string;
    exemplos?: string[];
  };

  const nome = (body.nome ?? '').trim().toLowerCase().replace(/\s+/g, '_');
  const categoria = (body.categoria ?? 'Utilidade').trim();
  const corpo = (body.corpo ?? '').trim();

  const val = validarTemplate({ nome, categoria, corpo });
  if (!val.ok) return c.json({ ok: false, campo: val.campo, erro: val.erro }, 400);

  const dup = await db
    .select()
    .from(templates)
    .where(and(eq(templates.usuarioId, user.id), eq(templates.nome, nome)))
    .limit(1);
  if (dup[0]) {
    return c.json({ ok: false, campo: 'nome', erro: 'Já existe um template com este nome.' }, 409);
  }

  const id = createId('tpl');
  const exemplos =
    body.exemplos && body.exemplos.length > 0
      ? body.exemplos
      : val.variaveis.map((n) => `Exemplo ${n}`);

  await db.insert(templates).values({
    id,
    usuarioId: user.id,
    nome,
    categoria,
    idioma: 'pt_BR',
    status: 'pendente',
    corpo,
    exemplosJson: JSON.stringify(exemplos),
    motivoRejeicao: null,
    atualizadoLabel: dataHojeLabel(),
    criadoEm: new Date().toISOString(),
  });

  await registrarAuditoria(db, user.id, 'template.criado', `Template ${nome} enviado para revisão`);
  return c.json({ ok: true, id, nome, status: 'pendente' }, 201);
});

templateRoutes.post('/api/templates/:id/reenviar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const id = c.req.param('id');
  const rows = await db
    .select()
    .from(templates)
    .where(and(eq(templates.id, id), eq(templates.usuarioId, user.id)))
    .limit(1);
  const tpl = rows[0];
  if (!tpl) return c.json({ ok: false, erro: 'Template não encontrado.' }, 404);

  const body = (await c.req.json().catch(() => ({}))) as { corpo?: string };
  const novoCorpo =
    (body.corpo ?? '').trim() ||
    'Olá {{1}}, preparamos uma condição especial de {{2}} na Forno Alto hoje.';

  const val = validarTemplate({ nome: tpl.nome, categoria: tpl.categoria, corpo: novoCorpo });
  if (!val.ok) return c.json({ ok: false, erro: val.erro }, 400);

  await db
    .update(templates)
    .set({
      corpo: novoCorpo,
      status: 'pendente',
      motivoRejeicao: null,
      atualizadoLabel: dataHojeLabel(),
    })
    .where(eq(templates.id, tpl.id));

  await registrarAuditoria(db, user.id, 'template.reenviado', `Template ${tpl.nome} reenviado`);
  return c.json({ ok: true, status: 'pendente' });
});

templateRoutes.post('/api/templates/sincronizar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const lista = await db.select().from(templates).where(eq(templates.usuarioId, user.id));
  await registrarAuditoria(
    db,
    user.id,
    'template.sincronizado',
    `${lista.length} templates conferidos`,
  );
  return c.json({
    ok: true,
    total: lista.length,
    divergencias: 0,
    modo: 'simulador',
    mensagem: 'Templates sincronizados com a Meta Cloud API (0 divergências).',
  });
});
