import type { Chave } from '../i18n';
import { renderAppShell, type ContextoShell } from './layout';

const COLUNAS: Array<[Chave, boolean]> = [
  ['camp.col_campanha', false],
  ['camp.col_status', false],
  ['camp.col_data', false],
  ['camp.col_enviadas', true],
  ['camp.col_entregues', true],
  ['camp.col_lidas', true],
  ['camp.col_respondidas', true],
  ['camp.col_acao', true],
];

export function renderCampanhasPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const fechar = `<button type="button" class="btn btn-ghost btn-sm" data-close-modal>${t('comum.fechar')}</button>`;
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('camp.titulo')}</h1>
        <p class="page-sub">${t('camp.sub')}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-nova-camp">${t('camp.nova')}</button>
      </div>
    </div>

    <section id="camp-kpis"></section>

    <section class="card pilha">
      <div class="card-head">
        <h2 class="card-title">${t('camp.historico')}</h2>
        <span class="info-wrap">
          <button type="button" class="info-btn" aria-label="${t('camp.sobre')}" aria-expanded="false">i</button>
          <span class="info-pop">
            <strong>${t('camp.regras')}</strong>
            ${t('camp.regras_texto')}
            <button type="button" class="btn btn-sm info-pop-close">${t('comum.entendi')}</button>
          </span>
        </span>
      </div>
      <div class="table-wrap">
        <table class="vtable">
          <thead><tr>${COLUNAS.map(([c, direita]) => `<th${direita ? ' class="r"' : ''}>${t(c)}</th>`).join('')}</tr></thead>
          <tbody id="camp-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="modal-scrim" id="modal-camp" role="dialog" aria-modal="true" aria-labelledby="modal-camp-t">
    <div class="modal">
      <div class="modal-head"><h2 id="modal-camp-t">${t('camp.agendar_titulo')}</h2>${fechar}</div>
      <div class="field" id="f-camp-nome">
        <label for="camp-nome">${t('camp.nome')}</label>
        <input id="camp-nome" type="text" placeholder="${t('camp.nome_ex')}">
        <span class="err-msg" id="err-camp-nome">${t('camp.nome_erro')}</span>
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="camp-tpl">${t('camp.tpl')}</label>
          <select id="camp-tpl"></select>
        </div>
        <div class="field">
          <label for="camp-lista">${t('camp.lista')}</label>
          <select id="camp-lista"></select>
        </div>
      </div>
      <div class="field">
        <label for="camp-data">${t('camp.data')}</label>
        <input id="camp-data" class="mono" type="text" placeholder="${t('camp.data_ex')}">
      </div>
      <div class="card-soft"><strong id="camp-rev-contatos">${t('camp.destinatarios', { n: 0 })}</strong></div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>${t('comum.cancelar')}</button>
        <button type="button" class="btn btn-primary" id="btn-agendar-camp">${t('camp.agendar')}</button>
      </div>
    </div>
  </div>

  <div class="modal-scrim" id="modal-cancelar-camp" role="alertdialog" aria-modal="true" aria-labelledby="modal-cancelar-camp-t">
    <div class="modal">
      <div class="modal-head"><h2 id="modal-cancelar-camp-t">${t('camp.cancelar_titulo')}</h2>${fechar}</div>
      <p class="muted">${t('camp.cancelar_texto')} <strong id="cancel-camp-nome"></strong></p>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>${t('camp.manter')}</button>
        <button type="button" class="btn btn-danger" id="btn-confirmar-cancelar-camp">${t('camp.confirmar')}</button>
      </div>
    </div>
  </div>`;

  return renderAppShell(ctx, {
    titulo: t('nav.campanhas'),
    paginaAtiva: 'campanhas',
    bodyHtml,
    scripts: ['/js/campanhas.js'],
  });
}
