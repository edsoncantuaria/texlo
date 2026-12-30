import { renderModaisAutomacoes } from './automacoes-modais';
import { renderAppShell, type ContextoShell } from './layout';

const NOS = [
  ['trigger', 'aut.gatilho', 'aut.gatilho_titulo', 'aut.gatilho_texto'],
  ['cond', 'aut.condicao', 'aut.condicao_titulo', 'aut.condicao_texto'],
  ['', 'aut.resposta', 'aut.resposta_titulo', 'aut.resposta_texto'],
  ['handoff', 'aut.transferir', 'aut.transferir_titulo', 'aut.transferir_texto'],
] as const;

export function renderAutomacoesPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const nos = NOS.map(
    ([classe, etapa, titulo, texto], i) => `<div class="flow-node ${classe}">
          <span class="mono flow-etapa">${i + 1}. ${t(etapa)}</span>
          <strong>${t(titulo)}</strong>
          <p class="muted">${t(texto)}</p>
        </div>`,
  ).join('<div class="flow-arrow" aria-hidden="true">→</div>');

  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('aut.titulo')}</h1>
        <p class="page-sub">${t('aut.sub')}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-nova-aut">${t('aut.nova')}</button>
      </div>
    </div>

    <section class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">${t('aut.fluxo')}</h2>
          <p class="muted">${t('aut.fluxo_texto')}</p>
        </div>
        <div class="page-actions">
          <span id="fluxo-status-chip"></span>
          <button type="button" class="btn btn-sm" id="btn-toggle-fluxo">${t('aut.desativar')}</button>
        </div>
      </div>
      <div class="flow-canvas" id="flow-canvas">${nos}</div>
      <div id="aut-extra-list" class="pilha"></div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">${t('aut.rapidas')}</h2>
          <span class="page-actions">
            <span class="mono muted" id="rr-count"></span>
            <button type="button" class="btn btn-sm" id="btn-nova-rr">${t('aut.nova_rapida')}</button>
          </span>
        </div>
        <div id="rr-list" class="pilha"></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">${t('aut.fora')}</h2>
          <span id="fora-chip"></span>
        </div>
        <p class="muted" id="fora-resumo"></p>
        <div class="page-actions">
          <button type="button" class="btn" id="btn-editar-fora">${t('aut.editar_aviso')}</button>
        </div>
      </div>
    </section>
  </main>
  ${renderModaisAutomacoes(t)}`;

  return renderAppShell(ctx, {
    titulo: t('nav.automacoes'),
    paginaAtiva: 'automacoes',
    bodyHtml,
    scripts: ['/js/automacoes.js'],
  });
}
