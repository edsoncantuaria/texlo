import type { ResumoMetricas } from '../whatsapp/metricas';
import { renderLandingSecoesInferiores } from './landing-sections';
import { escHtml, LOGO_SVG } from './layout';

interface MiniConversa {
  contato: string;
  previa: { texto: string; hora: string; daEquipe: boolean; estadoTick: string | null };
}

function ticksSvg(estado: string): string {
  const lbl = estado === 'enviada' ? 'Enviada' : estado === 'entregue' ? 'Entregue' : 'Lida';
  return `<span class="ticks" data-estado="${estado}" title="${lbl}" aria-label="${lbl}"><svg viewBox="0 0 18 12" aria-hidden="true"><path class="t1" d="M1.5 6.5 4.8 9.8 11.2 2.2"/><path class="t2" d="M7.2 8.2 9.2 9.8 15.8 2.2"/></svg></span>`;
}

export function renderLandingPage(opts: {
  metricas: ResumoMetricas;
  previewConvs: MiniConversa[];
}): string {
  const { metricas, previewConvs } = opts;
  const fmt = (n: number) => n.toLocaleString('pt-BR');
  const maxEnt = Math.max(1, ...metricas.diario.map((d) => d.entregues));

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Texlo — Starter WhatsApp Cloud API</title>
  <meta name="description" content="Starter Texlo: WhatsApp Cloud API com inbox multiatendente, templates aprovados, campanhas com opt-in, automações e webhook assinado.">
  <meta property="og:title" content="Texlo — Starter WhatsApp Cloud API">
  <meta property="og:description" content="Starter Texlo: WhatsApp Cloud API com estados visíveis (entregue, lida, falha), inbox, templates e webhook assinado.">
  <meta property="og:type" content="website">
  <meta property="og:image" content="/assets/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="/assets/og.png">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/css/visto.css">
  <link rel="stylesheet" href="/css/visto-app.css">
</head>
<body>
  <header class="land-header">
    <div class="land-inner land-nav">
      <a class="brand" href="/">
        <span class="brand-mark">${LOGO_SVG}</span>
        <span>Texlo</span>
        <span class="brand-tag">WhatsApp Cloud API</span>
      </a>
      <nav class="land-links" aria-label="Seções">
        <a href="#como-funciona">Como funciona</a>
        <a href="#recursos">Recursos</a>
        <a href="#nao-faz">O que não faz</a>
        <a href="#planos">Planos</a>
        <a href="#faq">Dúvidas</a>
      </nav>
      <div style="display:flex;gap:8px;align-items:center">
        <a class="btn btn-ghost btn-sm" href="/entrar">Entrar</a>
        <a class="btn btn-primary btn-sm" href="/inbox">Abrir console</a>
      </div>
    </div>
  </header>

  <main>
    <section class="hero">
      <div class="land-inner hero-grid">
        <div>
          <span class="chip chip-aprovado" style="margin-bottom:16px">WhatsApp Cloud API oficial da Meta · Texlo</span>
          <h1>WhatsApp Cloud API com cada estado visível, do envio ao selo.</h1>
          <p class="hero-lead">Starter reutilizável com inbox multiatendente, templates da Meta, campanhas com opt-in, automações e webhook assinado.</p>
          <div class="hero-cta">
            <a class="btn btn-primary btn-lg" href="/inbox">Abrir o inbox</a>
            <a class="btn btn-lg" href="/conectar">Conectar meu número</a>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><strong>24h</strong><span>janela de atendimento respeitada</span></div>
            <div class="hero-stat"><strong>HMAC</strong><span>webhook assinado SHA-256</span></div>
            <div class="hero-stat"><strong>3</strong><span>estados: enviada, entregue, lida</span></div>
          </div>
        </div>

        <div class="live-chat" aria-label="Exemplo ilustrativo de conversa">
          <div class="live-chat-head">
            <div>
              <div style="font-weight:600">Ana Beatriz</div>
              <div class="mono muted" style="font-size:12px">+55 (11) 99124-3310</div>
            </div>
            <span class="chip chip-aguardando">Aguardando</span>
          </div>
          <div style="padding:10px 18px;background:var(--surface);border-bottom:1px solid var(--linha)">
            <div class="fio-janela urgente" data-janela-min="252">
              <div class="fio-janela-label">
                <span>Janela aberta · fecha em <strong class="mono" data-janela-tempo>04h12</strong></span>
                <span class="mono">Rafael Souza</span>
              </div>
              <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(0.18)"></div></div>
            </div>
          </div>
          <div class="live-chat-body">
            <div class="bolha-row cliente">
              <div class="bolha bolha-cliente">
                O pedido 1842 já saiu para entrega?
                <div class="bolha-meta"><span>17:14</span></div>
              </div>
            </div>
            <div class="bolha-row minha">
              <div class="bolha bolha-minha">
                Saiu do forno agora, Ana! O entregador Marcos chega em cerca de 12 minutos.
                <div class="bolha-meta">
                  <span id="hero-tick-label">Lida</span><span>17:15</span><span id="hero-tick-slot"></span>
                </div>
              </div>
            </div>
          </div>
          <div class="live-chat-foot">
            <span>Exemplo ilustrativo do ciclo: enviada → entregue → lida</span>
            <button type="button" class="btn btn-sm btn-soft" id="btn-replay-tick">Repetir envio</button>
          </div>
        </div>
      </div>
    </section>

    <section class="visto-strip" aria-label="A linha do selo">
      <div class="land-inner" data-rev>
        <div class="visto-strip-head">
          <div>
            <span class="visto-strip-kicker mono">TEXLO AQUI • PEDIDO #1842</span>
            <h2>Starter WhatsApp Cloud API com estados visíveis: entregue, lida, falha</h2>
          </div>
          <button type="button" class="btn btn-sm btn-soft" id="btn-replay-strip">Simular ciclo</button>
        </div>
        <div class="visto-strip-msg">
          <div class="bolha bolha-minha visto-strip-bubble">
            <span>Olá Ana Beatriz, recebemos seu pedido #1842. Previsão de entrega: 17h35.</span>
            <div class="bolha-meta">
              <span id="strip-msg-label">Lida</span><span>16:48</span><span id="strip-tick-slot"></span>
            </div>
          </div>
        </div>
        <ol class="visto-timeline" id="visto-timeline">
          <li class="visto-step active" data-step="enviada">
            <div class="visto-step-top"><span class="mono">01 · Enviada</span>${ticksSvg('enviada')}</div>
            <p class="muted">Meta aceita o POST da API e devolve o <span class="mono">wamid</span> com 1 check.</p>
          </li>
          <li class="visto-step active" data-step="entregue">
            <div class="visto-step-top"><span class="mono">02 · Entregue</span>${ticksSvg('entregue')}</div>
            <p class="muted">Webhook <span class="mono">messages.status (delivered)</span> confirma chegada ao aparelho.</p>
          </li>
          <li class="visto-step active" data-step="lida">
            <div class="visto-step-top"><span class="mono">03 · Lida</span>${ticksSvg('lida')}</div>
            <p class="muted">Webhook <span class="mono">messages.status (read)</span> acende o duplo check no selo de aprovação.</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="land-section" id="como-funciona">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>Do selo do Primeiro check ao selo final, quatro estados</h2>
          <p>O mesmo fluxo que os bots e integrações da casa reaproveitam, sem esconder webhook nem credencial.</p>
        </div>
        <div class="step-grid stagger">
          <article class="card"><div class="step-num">01</div><h3 style="margin-bottom:6px">Conectar</h3><p class="muted">App Meta, token de acesso, verificação do número e mensagem de teste para um número seu.</p></article>
          <article class="card"><div class="step-num">02</div><h3 style="margin-bottom:6px">Enviar</h3><p class="muted">Texto livre na janela de 24h, templates aprovados com variáveis <span class="tpl-var">{{1}}</span>, botões e listas.</p></article>
          <article class="card"><div class="step-num">03</div><h3 style="margin-bottom:6px">Responder</h3><p class="muted">Inbox em três colunas com atribuição, notas internas, respostas rápidas e transferência limpa.</p></article>
          <article class="card"><div class="step-num">04</div><h3 style="margin-bottom:6px">Medir</h3><p class="muted">Taxa real de entrega, leitura e resposta por dia, por campanha e por atendente.</p></article>
        </div>
      </div>
    </section>

    <section class="land-section alt" id="recursos">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>Cada tela resolve uma operação real da Cloud API</h2>
          <p>Clique em qualquer módulo para abrir a tela interativa no console.</p>
        </div>
        <div class="recursos-grid">
          <article class="card recurso-destaque">
            <div class="recurso-destaque-copy">
              <div class="card-head"><h3 class="card-title">Inbox e janela de 24h</h3><span class="chip chip-aberta">Janela de 24h</span></div>
              <p class="muted" style="margin-bottom:16px">Fio visual do tempo restante sob o nome do contato, filtros em uma única linha e ticks somente na última mensagem da equipe.</p>
              <a class="btn btn-sm btn-primary" href="/inbox">Abrir inbox</a>
            </div>
            <div class="mini-inbox" aria-label="Recorte real da lista do inbox">
              ${previewConvs
                .map(
                  (c, idx) => `<div class="mini-conv-item${idx === 0 ? ' active' : ''}">
                <div class="conv-item-top"><span class="conv-item-name">${escHtml(c.contato)}</span><span class="conv-item-time">${escHtml(c.previa.hora)}</span></div>
                <div class="conv-item-prev">${c.previa.daEquipe ? `<span class="conv-item-you">Você:</span>${ticksSvg(c.previa.estadoTick || 'lida')}` : ''}<span class="conv-item-text">${escHtml(c.previa.texto)}</span></div>
              </div>`,
                )
                .join('')}
            </div>
          </article>

          <article class="card recurso-compact">
            <div class="card-head"><h3 class="card-title">Templates da Meta</h3><span class="chip chip-aprovado">Aprovação Meta</span></div>
            <p class="muted" style="margin-bottom:16px">Editor com prévia ao vivo, variáveis <span class="tpl-var">{{1}}</span>, categoria e reenvio de modelos rejeitados.</p>
            <a class="btn btn-sm" href="/templates" style="margin-top:auto;align-self:flex-start">Abrir templates</a>
          </article>

          <article class="card recurso-compact">
            <div class="card-head"><h3 class="card-title">Campanhas com opt-in</h3><span class="chip chip-concluida">Opt-in</span></div>
            <p class="muted" style="margin-bottom:16px">Agendamento com contagem de destinatários opt-in, envio pelo template aprovado e cancelamento em modal próprio.</p>
            <a class="btn btn-sm" href="/campanhas" style="margin-top:auto;align-self:flex-start">Abrir campanhas</a>
          </article>

          <article class="card recurso-destaque">
            <div class="recurso-destaque-copy">
              <div class="card-head"><h3 class="card-title">Métricas reais</h3><span class="chip chip-aprovado">${metricas.taxaEntrega} entrega</span></div>
              <p class="muted" style="margin-bottom:16px">Entrega, leitura e resposta diárias calculadas das mensagens registradas, com seletor de período e exportação CSV.</p>
              <a class="btn btn-sm btn-primary" href="/metricas">Abrir métricas</a>
            </div>
            <div class="mini-chart-box" aria-label="Recorte real do gráfico diário de métricas">
              <div class="mini-chart-head"><span class="mono muted" style="font-size:11px">${escHtml(metricas.periodoLabel)}</span><span class="mono" style="font-size:11px;color:var(--visto-escuro)">${fmt(metricas.lidas)} lidas</span></div>
              <div class="mini-chart-bars">
                ${metricas.diario
                  .map(
                    (d) => `<div class="mini-bar-col"><div class="mini-bar-stack">
                  <span class="mini-b-ent" style="height:${Math.round((d.entregues / maxEnt) * 60)}px"></span>
                  <span class="mini-b-lid" style="height:${Math.round((d.lidas / maxEnt) * 60)}px"></span>
                </div><span class="mini-bar-day">${d.dia.slice(0, 2)}</span></div>`,
                  )
                  .join('')}
              </div>
              <div class="mini-chart-foot"><span>${metricas.taxaEntrega} entregues</span><span>${metricas.taxaLeitura} lidas</span><span>${metricas.taxaResposta} resp.</span></div>
            </div>
          </article>

          <article class="card recurso-half">
            <div class="card-head"><h3 class="card-title">Automações e handoff</h3><span class="chip chip-neutro">Fluxo em nós</span></div>
            <p class="muted" style="margin-bottom:16px">Respostas rápidas, mensagem fora de horário e fluxo que transfere para atendente humano com contexto preservado.</p>
            <a class="btn btn-sm" href="/automacoes" style="margin-top:auto;align-self:flex-start">Abrir automações</a>
          </article>

          <article class="card recurso-half">
            <div class="card-head"><h3 class="card-title">Webhook assinado</h3><span class="chip chip-aprovado">HMAC-SHA256</span></div>
            <p class="muted" style="margin-bottom:16px">Verificação de X-Hub-Signature-256 com o segredo do app, token de verificação do desafio e estado real das mensagens (enviada, entregue, lida, falha).</p>
            <a class="btn btn-sm" href="/configuracoes" style="margin-top:auto;align-self:flex-start">Abrir configurações</a>
          </article>
        </div>
      </div>
    </section>

    ${renderLandingSecoesInferiores()}
  </main>

  <script src="/js/texlo.js"></script>
  <script src="/js/landing.js"></script>
</body>
</html>`;
}
