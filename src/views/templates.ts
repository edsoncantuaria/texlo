import { CATEGORIAS_TEMPLATE } from '../whatsapp/templates';
import { renderAppShell, type ContextoShell } from './layout';

export function renderTemplatesPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const categorias = CATEGORIAS_TEMPLATE.map(
    (c) => `<option value="${c}">${t(`categoria.${c}`)}</option>`,
  ).join('');
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('tpl.titulo')}</h1>
        <p class="page-sub">${t('tpl.sub')}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" id="btn-sync-meta">${t('tpl.sincronizar')}</button>
        <button type="button" class="btn btn-primary" id="btn-novo-tpl">${t('tpl.novo')}</button>
      </div>
    </div>

    <div class="filter-pills" id="tpl-filtros"></div>
    <section class="grid-3 stagger" id="tpl-grid"></section>
  </main>

  <div class="modal-scrim" id="modal-tpl" role="dialog" aria-modal="true" aria-labelledby="modal-tpl-t">
    <div class="modal modal-larga">
      <div class="modal-head">
        <h2 id="modal-tpl-t">${t('tpl.novo')}</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>${t('comum.fechar')}</button>
      </div>
      <div class="grid-2">
        <div class="field" id="f-tpl-nome">
          <label for="tpl-nome">${t('tpl.nome')}</label>
          <input id="tpl-nome" class="mono" type="text" placeholder="${t('tpl.nome_ex')}">
          <span class="err-msg" id="err-tpl-nome">${t('tpl.nome_erro')}</span>
        </div>
        <div class="field">
          <label for="tpl-cat">${t('tpl.categoria')}</label>
          <select id="tpl-cat">${categorias}</select>
        </div>
      </div>
      <div class="field" id="f-tpl-corpo">
        <label for="tpl-corpo">${t('tpl.corpo')}</label>
        <textarea id="tpl-corpo" placeholder="${t('tpl.corpo_ex')}"></textarea>
        <span class="err-msg" id="err-tpl-corpo">${t('tpl.corpo_erro')}</span>
      </div>
      <div class="field">
        <label for="tpl-exemplos">${t('tpl.exemplos')}</label>
        <input id="tpl-exemplos" type="text" placeholder="Ana | 1842">
      </div>
      <div class="field">
        <span class="rotulo">${t('tpl.previa')}</span>
        <div class="previa"><div class="bolha bolha-minha" id="tpl-previa-live"></div></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>${t('comum.cancelar')}</button>
        <button type="button" class="btn btn-primary" id="btn-salvar-tpl">${t('tpl.enviar')}</button>
      </div>
    </div>
  </div>`;

  return renderAppShell(ctx, {
    titulo: t('nav.templates'),
    paginaAtiva: 'templates',
    bodyHtml,
    scripts: ['/js/templates.js'],
  });
}
