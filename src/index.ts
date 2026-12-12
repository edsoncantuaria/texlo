import { Hono, type Context } from 'hono';
import { loadConfiguracao, resolveUsuario } from './auth';
import { despacharCampanhasVencidas } from './whatsapp/campanha-envio';
import { CredenciaisMetaAusentes } from './whatsapp/credenciais';
import { NumeroDeOutraConta } from './whatsapp/provider';
import { createDb } from './db/client';
import { authRoutes } from './routes/auth';
import { automacaoRoutes } from './routes/automacoes';
import { campanhaRoutes } from './routes/campanhas';
import { conectarRoutes } from './routes/conectar';
import { carregarConversasCompletas, inboxRoutes } from './routes/inbox';
import { metricasRoutes } from './routes/metricas';
import { carregarSerieDiaria } from './routes/metricas-queries';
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

app.get('/health', (c) => c.json({ ok: true, app: 'texlo' }));

app.onError((err, c) => {
  if (err instanceof CredenciaisMetaAusentes) {
    return c.json(
      {
        ok: false,
        code: 'VISTO-META-NAO-CONFIGURADA',
        erro: `A WhatsApp Cloud API não está configurada: defina ${err.faltando.join(', ')}.`,
      },
      503,
    );
  }
  if (err instanceof NumeroDeOutraConta) {
    return c.json({ ok: false, code: 'VISTO-NUMERO-DE-OUTRA-CONTA', erro: err.message }, 403);
  }
  console.error('[texlo] erro não tratado:', err);
  return c.json({ ok: false, erro: 'Erro interno do servidor.' }, 500);
});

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
  const config = await loadConfiguracao(db, usuario.id, c.env);
  const convs = await carregarConversasCompletas(db, usuario.id);
  const abertasCount = convs.filter((cv) => cv.status !== 'resolvida').length;
  return { db, usuario, config, convs, abertasCount };
}

app.get('/', async (c) => {
  const db = createDb(c.env.DB);
  const usuario = await resolveUsuario(c, db);
  const diario = usuario ? await carregarSerieDiaria(db, usuario.id, 7) : [];
  const metricas = agregarMetricas(diario, '7d');
  const convs = usuario ? await carregarConversasCompletas(db, usuario.id) : [];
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

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(despacharCampanhasVencidas(env, createDb(env.DB)).then(() => undefined));
  },
};

export { app };
