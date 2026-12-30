import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { campanhas } from '../db/schema';
import type { Env } from '../types';
import { agregarMetricas, gerarCsvMetricas } from '../whatsapp/metricas';
import { carregarAtendentes, carregarSerieDiaria, diasDoPeriodo } from './metricas-queries';

export const metricasRoutes = new Hono<{ Bindings: Env }>();

function parsePeriodo(raw?: string): '7d' | '30d' {
  return raw === '30d' ? '30d' : '7d';
}

metricasRoutes.get('/api/metricas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const periodo = parsePeriodo(c.req.query('periodo'));
  const dias = diasDoPeriodo(periodo);
  const resumo = agregarMetricas(await carregarSerieDiaria(db, user.id, dias), periodo);
  const camps = await db.select().from(campanhas).where(eq(campanhas.usuarioId, user.id));
  const atendentes = await carregarAtendentes(db, user.id, dias);

  return c.json({
    ok: true,
    resumo,
    atendentes,
    campanhas: camps.map((camp) => ({
      id: camp.id,
      nome: camp.nome,
      enviadas: camp.enviadas,
      entregues: camp.entregues,
      lidas: camp.lidas,
      respondidas: camp.respondidas,
    })),
  });
});

metricasRoutes.get('/api/metricas/export.csv', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.text(tradutorDe(c)('erro.nao_autenticado'), 401);

  const periodo = parsePeriodo(c.req.query('periodo'));
  const resumo = agregarMetricas(
    await carregarSerieDiaria(db, user.id, diasDoPeriodo(periodo)),
    periodo,
  );
  const csv = gerarCsvMetricas(resumo.diario);

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="texlo-metricas-${periodo}.csv"`,
    },
  });
});

metricasRoutes.get('/api/configuracoes', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  const cfg = await loadConfiguracao(db, user.id, c.env);
  return c.json({ ok: true, configuracao: cfg });
});
