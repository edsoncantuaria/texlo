import type { Chave } from '../i18n';
import { renderAppShell, type ContextoShell } from './layout';

export function renderConfiguracoesPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const somenteLeitura = (id: string, rotulo: Chave, vazio?: Chave): string =>
    `<div class="field">
          <label for="${id}">${t(rotulo)}</label>
          <input id="${id}" class="mono" type="text" readonly${vazio ? ` placeholder="${t(vazio)}"` : ''}>
        </div>`;
  const colunas = `<th>ID</th><th>${t('cfg.col_evento')}</th><th>${t('cfg.col_origem')}</th><th>HTTP</th><th>${t('cfg.col_latencia')}</th><th class="r">${t('cfg.col_horario')}</th><th class="r">${t('cfg.col_acoes')}</th>`;

  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('cfg.titulo')}</h1>
        <p class="page-sub">${t('cfg.sub')}</p>
      </div>
    </div>

    <section class="grid-2">
      <div class="card pilha">
        <div class="card-head">
          <h2 class="card-title">${t('cfg.credenciais')}</h2>
          <span class="chip chip-neutro" id="cfg-cred-chip">${t('cfg.verificando')}</span>
        </div>
        ${somenteLeitura('cfg-token', 'cfg.token', 'cfg.token_ph')}
        ${somenteLeitura('cfg-phone-id', 'cfg.phone', 'cfg.nao_configurado')}
        <div class="card-foot">
          <span class="muted">${t('cfg.numero')} <strong class="mono" id="cfg-num-sim"></strong></span>
          <a class="btn btn-sm btn-soft" href="/conectar">${t('cfg.passos')}</a>
        </div>
      </div>

      <div class="card pilha">
        <div class="card-head">
          <h2 class="card-title">${t('cfg.webhook')}</h2>
          <span class="chip chip-neutro" id="wh-status-chip">${t('cfg.aguardando')}</span>
        </div>
        ${somenteLeitura('cfg-wh-url', 'cfg.url')}
        ${somenteLeitura('cfg-wh-sec', 'cfg.segredo', 'cfg.segredo_ph')}
        <div class="card-foot">
          <span class="muted">${t('cfg.ultimo')} <strong class="mono" id="wh-ultimo">${t('cfg.nenhum')}</strong></span>
          <button type="button" class="btn btn-primary btn-sm" id="btn-testar-wh">${t('cfg.validar')}</button>
        </div>
      </div>
    </section>

    <section class="card pilha">
      <h2 class="card-title">${t('cfg.numero_estados')}</h2>
      <div class="page-actions">
        <a class="btn btn-sm" href="/conectar">${t('nav.conectar')}</a>
        <a class="btn btn-sm" href="/estados">${t('nav.estados')}</a>
      </div>
    </section>

    <section class="card pilha">
      <div class="card-head">
        <h2 class="card-title">${t('cfg.log')}</h2>
        <span class="mono muted" id="wh-total-evts"></span>
      </div>
      <div class="table-wrap">
        <table class="vtable">
          <thead><tr>${colunas}</tr></thead>
          <tbody id="wh-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="modal-scrim" id="modal-payload" role="dialog" aria-modal="true" aria-labelledby="modal-payload-t">
    <div class="modal modal-larga">
      <div class="modal-head">
        <h2 id="modal-payload-t">${t('cfg.payload')}</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>${t('comum.fechar')}</button>
      </div>
      <pre id="evt-payload-pre" class="mono previa"></pre>
    </div>
  </div>`;

  return renderAppShell(ctx, {
    titulo: t('nav.configuracoes'),
    paginaAtiva: 'configuracoes',
    bodyHtml,
    scripts: ['/js/configuracoes.js'],
  });
}
