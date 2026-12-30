import { Hono, type Context } from 'hono';
import { loadConfiguracao, resolveUsuario } from './auth';
import { despacharCampanhasVencidas } from './whatsapp/campanha-envio';
import { CredenciaisMetaAusentes } from './whatsapp/credenciais';
import { NumeroDeOutraConta } from './whatsapp/provider';
import { createDb } from './db/client';
import { tradutorDe } from './i18n/request';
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
import type { Pagina } from './views/documento';
import { renderLandingPage } from './views/landing';
import type { ContextoShell } from './views/layout';
import { renderMetricasPage } from './views/metricas';
import { renderTemplatesPage } from './views/templates';

const app = new Hono<{ Bindings: Env }>();

app.get('/health', (c) => c.json({ ok: true, app: 'texlo' }));

app.onError((err, c) => {
  const t = tradutorDe(c);
  if (err instanceof CredenciaisMetaAusentes) {
    return c.json(
      {
        ok: false,
        code: 'TEXLO-META-NAO-CONFIGURADA',
        erro: t('api.meta_config', { lista: err.faltando.join(', ') }),
      },
      503,
    );
  }
  if (err instanceof NumeroDeOutraConta) {
    return c.json(
      { ok: false, code: 'TEXLO-NUMERO-DE-OUTRA-CONTA', erro: t('api.numero_outra') },
      403,
    );
  }
  console.error('[texlo] erro não tratado:', err);
  return c.json({ ok: false, erro: t('erro.interno') }, 500);
});

app.route('/', authRoutes);
app.route('/', webhookRoutes);
app.route('/', conectarRoutes);
app.route('/', inboxRoutes);
app.route('/', templateRoutes);
app.route('/', campanhaRoutes);
app.route('/', automacaoRoutes);
app.route('/', metricasRoutes);

const pagina = (c: Context<{ Bindings: Env }>): Pagina => ({ t: tradutorDe(c), url: c.req.url });

async function carregarContextoShell(c: Context<{ Bindings: Env }>): Promise<ContextoShell | null> {
  const db = createDb(c.env.DB);
  const usuario = await resolveUsuario(c, db);
  if (!usuario) return null;
  const config = await loadConfiguracao(db, usuario.id, c.env);
  const convs = await carregarConversasCompletas(db, usuario.id);
  const abertasCount = convs.filter((cv) => cv.status !== 'resolvida').length;
  return { ...pagina(c), usuario, config, abertasCount };
}

const CONSOLE = {
  '/conectar': renderConectarPage,
  '/inbox': renderInboxPage,
  '/templates': renderTemplatesPage,
  '/campanhas': renderCampanhasPage,
  '/automacoes': renderAutomacoesPage,
  '/metricas': renderMetricasPage,
  '/configuracoes': renderConfiguracoesPage,
  '/estados': renderEstadosPage,
};

app.get('/', (c) => c.html(renderLandingPage(pagina(c))));

app.get('/entrar', (c) => c.html(renderLoginPage(pagina(c))));
app.get('/cadastro', (c) => c.html(renderCadastroPage(pagina(c))));
app.get('/recuperar', (c) => c.html(renderRecuperarPage(pagina(c), c.req.query('token'))));

for (const [rota, render] of Object.entries(CONSOLE)) {
  app.get(rota, async (c) => {
    const ctx = await carregarContextoShell(c);
    if (!ctx) return c.redirect('/entrar');
    return c.html(render(ctx));
  });
}

app.get('/conversa/:id', async (c) => {
  const ctx = await carregarContextoShell(c);
  if (!ctx) return c.redirect('/entrar');
  return c.html(renderConversaPage(ctx, c.req.param('id')));
});

app.get('/404', (c) => c.html(render404Page(pagina(c), '/pagina-desconhecida'), 404));
app.notFound((c) => c.html(render404Page(pagina(c), new URL(c.req.url).pathname), 404));

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(despacharCampanhasVencidas(env, createDb(env.DB)).then(() => undefined));
  },
};

export { app };
