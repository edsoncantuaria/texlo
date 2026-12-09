import { asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { loadConfiguracao, randomHex, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { campanhas, configuracoes, metricasDiarias } from '../db/schema';
import type { AtendenteResumo, Env } from '../types';
import { exigirModoTesteOuRegistrar, registrarAuditoria } from '../whatsapp/guard';
import { agregarMetricas, gerarCsvMetricas } from '../whatsapp/metricas';

export const ATENDENTES_PADRAO: AtendenteResumo[] = [
  {
    id: 'mariana',
    nome: 'Mariana Lopes',
    iniciais: 'ML',
    cargo: 'Administradora',
    respondidas: 2486,
    tempoMedio: '2 min 10 s',
  },
  {
    id: 'rafael',
    nome: 'Rafael Souza',
    iniciais: 'RS',
    cargo: 'Atendimento',
    respondidas: 2103,
    tempoMedio: '3 min 05 s',
  },
  {
    id: 'julia',
    nome: 'Júlia Mendes',
    iniciais: 'JM',
    cargo: 'Atendimento',
    respondidas: 1625,
    tempoMedio: '2 min 42 s',
  },
];

export const metricasRoutes = new Hono<{ Bindings: Env }>();

function parsePeriodo(raw?: string): 'dez09' | '7d' | '30d' {
  if (raw === '7d' || raw === '30d') return raw;
  return 'dez09';
}

metricasRoutes.get('/api/metricas', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const periodo = parsePeriodo(c.req.query('periodo'));
  const rows = await db
    .select()
    .from(metricasDiarias)
    .where(eq(metricasDiarias.usuarioId, user.id))
    .orderBy(asc(metricasDiarias.dataIso));

  const diario = rows.map((r) => ({
    dia: r.diaLabel,
    dataIso: r.dataIso,
    enviadas: r.enviadas,
    entregues: r.entregues,
    lidas: r.lidas,
    respondidas: r.respondidas,
  }));

  const resumo = agregarMetricas(diario, periodo);
  const camps = await db.select().from(campanhas).where(eq(campanhas.usuarioId, user.id));

  const fator = periodo === '7d' ? resumo.respondidas / 6214 : 1;
  const atendentes = ATENDENTES_PADRAO.map((a, idx) => {
    if (periodo !== '7d') return a;
    if (idx === ATENDENTES_PADRAO.length - 1) {
      const somaAnteriores =
        Math.round(ATENDENTES_PADRAO[0]!.respondidas * fator) +
        Math.round(ATENDENTES_PADRAO[1]!.respondidas * fator);
      return { ...a, respondidas: Math.max(0, resumo.respondidas - somaAnteriores) };
    }
    return { ...a, respondidas: Math.round(a.respondidas * fator) };
  });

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
  if (!user) return c.text('Não autenticado.', 401);

  const periodo = parsePeriodo(c.req.query('periodo'));
  const rows = await db
    .select()
    .from(metricasDiarias)
    .where(eq(metricasDiarias.usuarioId, user.id))
    .orderBy(asc(metricasDiarias.dataIso));

  const diario = rows.map((r) => ({
    dia: r.diaLabel,
    dataIso: r.dataIso,
    enviadas: r.enviadas,
    entregues: r.entregues,
    lidas: r.lidas,
    respondidas: r.respondidas,
  }));
  const resumo = agregarMetricas(diario, periodo);
  const csv = gerarCsvMetricas(resumo.diario);

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="visto-metricas-${periodo}.csv"`,
    },
  });
});

metricasRoutes.get('/api/configuracoes', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const cfg = await loadConfiguracao(db, user.id);
  return c.json({ ok: true, configuracao: cfg });
});

metricasRoutes.post('/api/configuracoes/token/regenerar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Regeneração do token da API',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const suf = randomHex(2);
  const tokenMascarado = `EAAB_exemplo…${suf}`;
  const tokenExemploCompleto = `EAAB_exemplo_demo_nao_usar_em_prod_${suf}`;

  await db
    .update(configuracoes)
    .set({ tokenMascarado, tokenExemploCompleto, atualizadoEm: new Date().toISOString() })
    .where(eq(configuracoes.usuarioId, user.id));
  await registrarAuditoria(
    db,
    user.id,
    'config.token_regenerado',
    `Token exemplo ${tokenMascarado}`,
  );
  return c.json({ ok: true, tokenMascarado, tokenExemploCompleto });
});

metricasRoutes.post('/api/configuracoes/ambiente', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const body = (await c.req.json().catch(() => ({}))) as { modo?: string };
  const modo = body.modo === 'producao' ? 'producao' : 'teste';
  await db
    .update(configuracoes)
    .set({ modoAmbiente: modo, atualizadoEm: new Date().toISOString() })
    .where(eq(configuracoes.usuarioId, user.id));
  await registrarAuditoria(db, user.id, 'config.ambiente', `Ambiente alterado para ${modo}`);
  return c.json({ ok: true, modo });
});
