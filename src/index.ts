import { asc, eq } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { loadConfiguracao, resolveUsuario } from './auth';
import { createDb } from './db/client';
import { metricasDiarias } from './db/schema';
import { authRoutes } from './routes/auth';
import { automacaoRoutes } from './routes/automacoes';
import { campanhaRoutes } from './routes/campanhas';
import { conectarRoutes } from './routes/conectar';
import { carregarConversasCompletas, inboxRoutes } from './routes/inbox';
import { metricasRoutes } from './routes/metricas';
import { templateRoutes } from './routes/templates';
import { webhookRoutes } from './routes/webhooks';
import type { Env } from './types';
import {
  render404Page,
  renderCadastroPage,
  renderLoginPage,
  renderRecuperarPage,
} from './views/auth-pages';
import { renderAutomacoesPage } from './views/automacoes';
import { renderCampanhasPage } from './views/campanhas';
import { renderConectarPage } from './views/conectar';
import { renderConfiguracoesPage } from './views/configuracoes';
import { renderConversaPage } from './views/conversa';
import { renderEstadosPage } from './views/estados';
import { renderInboxPage } from './views/inbox';
import { renderLandingPage } from './views/landing';
import { renderMetricasPage } from './views/metricas';
import { renderTemplatesPage } from './views/templates';
import { agregarMetricas } from './whatsapp/metricas';

const app = new Hono<{ Bindings: Env }>();

app.get('/health', (c) =>
  c.json({
    ok: true,
    app: 'visto',
    env: c.env.APP_ENV ?? 'unset',
    mode: c.env.WHATSAPP_MODE ?? 'test',
  }),
);

app.route('/', authRoutes);
app.route('/', webhookRoutes);
app.route('/', conectarRoutes);
app.route('/', inboxRoutes);
app.route('/', templateRoutes);
app.route('/', campanhaRoutes);
app.route('/', automacaoRoutes);
app.route('/', metricasRoutes);

async function carregarContextoShell(c: Context<{ Bindings: Env }>) {
  const db = createDb(c.env.DB);
  const usuario = await resolveUsuario(c, db);
  if (!usuario) return null;
  const config = await loadConfiguracao(db, usuario.id);
  const convs = await carregarConversasCompletas(db, usuario.id);
  const abertasCount = convs.filter((cv) => cv.status !== 'resolvida').length;
  return { db, usuario, config, convs, abertasCount };
}

app.get('/', async (c) => {
  const db = createDb(c.env.DB);
  const usuario = await resolveUsuario(c, db);
  const userId = usuario?.id ?? 'usr_forno_alto';
  const rows = await db
    .select()
    .from(metricasDiarias)
    .where(eq(metricasDiarias.usuarioId, userId))
    .orderBy(asc(metricasDiarias.dataIso));
  const diario = rows.map((r) => ({
    dia: r.diaLabel,
    dataIso: r.dataIso,
    enviadas: r.enviadas,
    entregues: r.entregues,
    lidas: r.lidas,
    respondidas: r.respondidas,
  }));
  const metricas = agregarMetricas(diario, 'dez09');
  const convs = await carregarConversasCompletas(db, userId);
  return c.html(renderLandingPage({ metricas, previewConvs: convs.slice(0, 3) }));
});

app.get('/entrar', (c) => c.html(renderLoginPage()));
app.get('/cadastro', (c) => c.html(renderCadastroPage()));
app.get('/recuperar', (c) => c.html(renderRecuperarPage(c.req.query('token'))));

app.get('/conectar', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderConectarPage(ctx));
});

app.get('/inbox', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderInboxPage(ctx));
});

app.get('/conversa/:id', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderConversaPage({ ...ctx, convId: c.req.param('id') }));
});

app.get('/templates', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderTemplatesPage(ctx));
});

app.get('/campanhas', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderCampanhasPage(ctx));
});

app.get('/automacoes', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderAutomacoesPage(ctx));
});

app.get('/metricas', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderMetricasPage(ctx));
});

app.get('/configuracoes', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderConfiguracoesPage(ctx));
});

app.get('/estados', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderEstadosPage(ctx));
});

app.get('/404', (c) => c.html(render404Page('/pagina-desconhecida'), 404));
app.notFound((c) => c.html(render404Page(new URL(c.req.url).pathname), 404));

export default app;
