import { renderLandingSecoes } from './landing-sections';
import { CSS_LINKS, LOGO_SVG, ticksSvg } from './layout';

/** Caminho real da mensagem pelo código: cada selo aponta para o arquivo que faz o passo. */
const ROTA = [
  {
    nome: 'Envio',
    texto: 'A rota valida a janela de 24h antes de chamar a Meta.',
    arquivo: 'src/routes/inbox.ts',
  },
  {
    nome: 'Cloud API',
    texto: 'Cliente oficial atrás da interface WhatsAppProvider.',
    arquivo: 'src/whatsapp/meta-client.ts',
  },
  {
    nome: 'Webhook',
    texto: 'Só entra com X-Hub-Signature-256 válida.',
    arquivo: 'src/whatsapp/webhook.ts',
  },
  {
    nome: 'D1',
    texto: 'Contatos, conversas, mensagens e eventos.',
    arquivo: 'src/db/schema.ts',
  },
  {
    nome: 'Inbox',
    texto: 'Cada mensagem mostra o estado informado pelo webhook.',
    arquivo: 'public/js/inbox.js',
  },
];

const CARIMBO = `<svg class="carimbo-postal carimba" viewBox="0 0 200 200" aria-hidden="true">
  <defs><path id="arco" d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0"/></defs>
  <circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="56"/>
  <text><textPath href="#arco" textLength="440">TEXLO • WHATSAPP CLOUD API • LICENÇA MIT •</textPath></text>
  <path class="tick-duplo" d="m62 102 17 17 34-40M93 111l8 8 34-40"/>
</svg>`;

export function renderLandingPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Texlo — starter da WhatsApp Cloud API</title>
  <meta name="description" content="Texlo é uma base de código para construir sobre a WhatsApp Cloud API: inbox, templates, campanhas com opt-in, automações e webhook assinado em Cloudflare Workers + D1.">
  <meta name="theme-color" content="#FFFFFF">
  <meta property="og:title" content="Texlo — starter da WhatsApp Cloud API">
  <meta property="og:description" content="Base de código para desenvolvedor: webhook assinado, inbox, templates e automações em Cloudflare Workers + D1.">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Texlo">
  <meta property="og:image" content="/assets/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="/assets/og.png">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  ${CSS_LINKS}
</head>
<body class="landing">
  <header class="land-header">
    <div class="land-inner land-nav">
      <a class="brand" href="/"><span class="brand-mark">${LOGO_SVG}</span><span>Texlo</span></a>
      <nav class="land-links" aria-label="Seções">
        <a href="#arquitetura">Arquitetura</a>
        <a href="#modulos">Módulos</a>
        <a href="#reaproveitar">Reaproveitar</a>
        <a href="#configuracao">Configuração</a>
        <a href="#faq">Dúvidas</a>
      </nav>
      <div class="land-acoes">
        <a class="btn btn-ghost btn-sm" href="/entrar">Entrar</a>
        <a class="btn btn-primary btn-sm" href="/inbox">Abrir console</a>
      </div>
    </div>
  </header>

  <main>
    <section class="capa">
      <div class="land-inner">
        ${CARIMBO}
        <p class="sobretitulo">Starter · Cloudflare Workers + D1 + Hono · TypeScript strict</p>
        <h1>Uma base para construir sobre a WhatsApp Cloud API.</h1>
        <p class="capa-lead">Webhook assinado, inbox com janela de 24h, templates, campanhas com opt-in e automações já escritos. Você clona, configura as variáveis e desenvolve o seu produto em cima.</p>
        <div class="capa-acoes">
          <a class="btn btn-primary btn-lg" href="#reaproveitar">Como reaproveitar</a>
          <a class="btn btn-lg" href="/inbox">Abrir o console</a>
        </div>
      </div>
    </section>

    <section class="land-section" id="arquitetura">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>A rota de uma mensagem</h2>
          <p>Cinco passos, cada um em um lugar do repositório.</p>
        </div>
        <ol class="rota">
          ${ROTA.map(
            (p, i) => `<li class="folha selo rota-selo">
            <span class="mono rota-num">0${i + 1}</span>
            <h3>${p.nome}</h3>
            <p>${p.texto}</p>
            <code class="mono">${p.arquivo}</code>
          </li>`,
          ).join('')}
        </ol>

        <div class="folha selo ciclo">
          <div class="ciclo-msg">
            <div class="bolha bolha-minha">
              Seu pedido saiu para entrega.
              <div class="bolha-meta"><span>17:15</span><span id="hero-tick-slot">${ticksSvg('lida')}</span></div>
            </div>
            <p class="muted">Exemplo ilustrativo do ciclo de estados.</p>
            <button type="button" class="btn btn-sm" id="btn-replay-tick">Repetir ciclo</button>
          </div>
          <ol class="ciclo-estados" id="ciclo-estados">
            <li class="atual" data-step="enviada">${ticksSvg('enviada')}<span>A API aceitou o envio e devolveu o <span class="mono">wamid</span>.</span></li>
            <li class="atual" data-step="entregue">${ticksSvg('entregue')}<span>Webhook <span class="mono">delivered</span>: chegou ao aparelho.</span></li>
            <li class="atual" data-step="lida">${ticksSvg('lida')}<span>Webhook <span class="mono">read</span>: a pessoa abriu.</span></li>
            <li class="falhou"><span class="ticks" data-estado="falha"><svg viewBox="0 0 18 12" aria-hidden="true"><path class="t1" d="M5 2.5 13 9.5M13 2.5 5 9.5"/></svg><span class="ticks-rotulo">Falha</span></span><span>Webhook <span class="mono">failed</span>: estado final, não volta a avançar.</span></li>
          </ol>
        </div>
      </div>
    </section>

    ${renderLandingSecoes()}

  <script src="/js/texlo.js"></script>
  <script src="/js/landing.js"></script>
</body>
</html>`;
}
