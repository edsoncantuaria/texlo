import { renderLandingSecoes } from './landing-sections';
import { CSS_LINKS, LOGO_SVG, ticksSvg } from './layout';

/** Índice da landing: os cinco estágios do protocolo de uma mensagem. */
const INDICE = [
  ['01', 'Template', '#passo-template'],
  ['02', 'Janela', '#passo-janela'],
  ['03', 'Envio', '#passo-envio'],
  ['04', 'Webhook', '#passo-webhook'],
  ['05', 'Inbox', '#modulos'],
] as const;

const CARIMBO = `<svg class="carimbo-postal carimba" viewBox="0 0 200 200" aria-hidden="true">
  <defs><path id="arco" d="M100 100m-72 0a72 72 0 1 1 144 0a72 72 0 1 1-144 0"/></defs>
  <circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="56"/>
  <text><textPath href="#arco" textLength="440">TEXLO • WHATSAPP CLOUD API • LICENÇA MIT •</textPath></text>
  <path class="tick-duplo" d="m62 102 17 17 34-40M93 111l8 8 34-40"/>
</svg>`;

/** Folha de protocolo interativa: template, janela, envio e webhook, na ordem real. */
function protocoloFolha(): string {
  return `<div class="folha selo-picotado protocolo" id="protocolo">
    <div class="protocolo-head">
      <span class="mono protocolo-num">Protocolo nº 0001</span>
      <span class="mono protocolo-wamid"><span class="protocolo-wamid-rotulo">wamid de exemplo</span> wamid.EX&nbsp;BGKQ4vUmcmY</span>
    </div>
    <ol class="protocolo-passos">
      <li class="protocolo-passo" id="passo-template" data-passo="template">
        <span class="mono protocolo-indice" aria-hidden="true">01</span>
        <div class="protocolo-corpo">
          <h3>Template aprovado</h3>
          <p class="muted">A Meta aprova o modelo e o envio passa a usar o nome aprovado.</p>
          <code class="mono">src/whatsapp/templates.ts</code>
        </div>
        <span class="selo-picotado selo-estado selo-aprovado" data-selo="aprovado"><span class="mono">Aprovado</span></span>
      </li>
      <li class="protocolo-passo" id="passo-janela" data-passo="janela">
        <span class="mono protocolo-indice" aria-hidden="true">02</span>
        <div class="protocolo-corpo">
          <h3>Janela de 24 horas</h3>
          <p class="muted">Texto livre só até 24 horas depois da última mensagem do contato.</p>
          <code class="mono">src/whatsapp/janela.ts</code>
        </div>
        <span class="protocolo-janela" data-janela>
          <span class="protocolo-janela-tempo mono" data-janela-tempo>24:00</span>
          <span class="fio-janela-bar"><span class="fio-janela-fill" data-janela-fill></span></span>
        </span>
      </li>
      <li class="protocolo-passo" id="passo-envio" data-passo="envio">
        <span class="mono protocolo-indice" aria-hidden="true">03</span>
        <div class="protocolo-corpo">
          <h3>Envio e confirmações</h3>
          <p class="muted">A API devolve o wamid; os estados chegam pelo webhook, um por mensagem.</p>
          <code class="mono">src/routes/inbox.ts · src/whatsapp/meta-client.ts</code>
        </div>
        <span class="protocolo-ticks" id="protocolo-ticks">${ticksSvg('enviada')}</span>
      </li>
      <li class="protocolo-passo" id="passo-webhook" data-passo="webhook">
        <span class="mono protocolo-indice" aria-hidden="true">04</span>
        <div class="protocolo-corpo">
          <h3>Webhook assinado</h3>
          <p class="muted">Só entra evento com X-Hub-Signature-256 válida.</p>
          <code class="mono">src/whatsapp/webhook.ts</code>
        </div>
        <svg class="carimbo-assinado" data-selo="assinado" hidden viewBox="0 0 120 120" aria-hidden="true">
          <defs><path id="arco-wh" d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0"/></defs>
          <circle cx="60" cy="60" r="55"/><circle cx="60" cy="60" r="33"/>
          <text><textPath href="#arco-wh" textLength="252">WEBHOOK • ASSINADO • SHA-256 •</textPath></text>
          <path class="tick-duplo" d="m38 62 12 12 24-28"/>
        </svg>
      </li>
    </ol>
    <div class="protocolo-acoes">
      <button type="button" class="btn btn-primary btn-sm" id="btn-rodar-protocolo">Rodar protocolo</button>
      <button type="button" class="btn btn-sm" id="btn-falha-protocolo">Simular falha</button>
      <span class="protocolo-aviso">Demonstração com dados de exemplo.</span>
    </div>
    <span class="selo-picotado carimbo-falha" data-carimbo-falha hidden><span class="mono">Falhou</span></span>
    <span class="sr-only" role="status" id="protocolo-status"></span>
  </div>`;
}

export function renderLandingPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Texlo — starter da WhatsApp Cloud API</title>
  <meta name="description" content="Texlo é uma base de código para construir sobre a WhatsApp Cloud API: inbox, templates, campanhas com opt-in, automações e webhook assinado em Cloudflare Workers + D1.">
  <meta name="theme-color" content="#0A4D73">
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
      <nav class="land-indice" aria-label="Protocolo da mensagem">
        ${INDICE.map(
          ([num, nome, href]) =>
            `<a class="selo-picotado indice-selo" href="${href}"><span class="mono">${num}</span>${nome}</a>`,
        ).join('')}
      </nav>
      <div class="land-acoes">
        <a class="btn btn-ghost btn-sm" href="/entrar">Entrar</a>
        <a class="btn btn-sm" href="/inbox">Abrir console</a>
      </div>
    </div>
  </header>

  <main>
    <section class="capa">
      <div class="land-inner capa-grade">
        <div class="capa-texto">
          ${CARIMBO}
          <p class="sobretitulo">Starter · Cloudflare Workers + D1 + Hono · TypeScript strict</p>
          <h1>Uma base para construir sobre a WhatsApp Cloud API.</h1>
          <p class="capa-lead">Webhook assinado, janela de 24 horas, templates e automações já escritos. Clone e desenvolva o seu produto em cima.</p>
          <div class="capa-acoes">
            <a class="btn btn-primary btn-lg" href="/inbox">Abrir o console</a>
            <a class="btn btn-ghost btn-lg" href="#reaproveitar">Como reaproveitar</a>
          </div>
        </div>
        ${protocoloFolha()}
      </div>
    </section>

    ${renderLandingSecoes()}

  <script src="/js/texlo.js"></script>
  <script src="/js/landing.js"></script>
</body>
</html>`;
}
