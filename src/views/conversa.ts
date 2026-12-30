import { icone } from './icons';
import { escHtml, renderAppShell, type ContextoShell } from './layout';

export function renderConversaPage(ctx: ContextoShell, convId: string): string {
  const { t } = ctx;
  const bodyHtml = `<main class="page-body" id="conversa-main">
    <div class="page-head">
      <div class="conv-head-left">
        <a class="back-link" href="/inbox">${t('conv.voltar')}</a>
        <div class="conv-head-title">
          <h1 id="det-nome">${t('conv.titulo')}</h1>
          <span class="mono conv-head-tel" id="det-tel"></span>
          <span id="det-chip"></span>
        </div>
      </div>
      <div class="page-actions">
        <select id="det-transf" aria-label="${t('conv.transferir')}"></select>
        <button type="button" class="btn btn-primary" id="det-toggle-status">${t('inbox.resolver')}</button>
      </div>
    </div>

    <div class="card">
      <div class="fio-janela" id="det-fio"></div>
    </div>

    <section class="card conv-card">
      <div class="chat-messages" id="det-msgs"></div>
      <div class="chat-composer">
        <div class="field conv-tipo">
          <label for="cf-tipo">${t('conv.tipo')}</label>
          <select id="cf-tipo">
            <option value="texto">${t('conv.texto')}</option>
            <option value="template">${t('conv.template')}</option>
            <option value="botoes">${t('conv.botoes')}</option>
            <option value="lista">${t('conv.lista')}</option>
          </select>
        </div>
        <div id="composer-fields"></div>
        <div class="composer-acoes">
          <span class="page-actions">
            <span class="info-wrap">
              <button type="button" class="info-btn" aria-label="${t('conv.sobre_estado')}" aria-expanded="false">i</button>
              <span class="info-pop">
                <strong>${t('conv.estado_titulo')}</strong>
                ${t('conv.estado_texto')}
                <button type="button" class="btn btn-sm info-pop-close">${t('comum.entendi')}</button>
              </span>
            </span>
            <button type="button" class="btn btn-sm btn-ghost" id="btn-ver-rr" aria-expanded="false" aria-controls="composer-drawer">${t('inbox.rapidas')}</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btn-ver-previa" aria-expanded="false" aria-controls="composer-drawer">${t('conv.previa')}</button>
          </span>
          <button type="button" class="btn btn-primary" id="det-enviar">${icone('enviar')}<span>${t('conv.enviar')}</span></button>
        </div>
      </div>
    </section>

    <aside class="inbox-info-col contato-drawer" id="composer-drawer" aria-label="${t('conv.drawer')}" aria-hidden="true" inert>
      <div class="drawer-head">
        <strong id="composer-drawer-titulo">${t('inbox.rapidas')}</strong>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-fechar-drawer" aria-label="${t('conv.fechar_painel')}">${t('comum.fechar')}</button>
      </div>
      <div id="drawer-secao-rr"><div id="det-rr" class="pilha"></div></div>
      <div id="drawer-secao-previa" hidden><div id="det-previa" class="previa"></div></div>
    </aside>
  </main>`;

  return renderAppShell(ctx, {
    titulo: t('conv.titulo'),
    paginaAtiva: 'inbox',
    bodyHtml,
    scripts: ['/js/conversa.js'],
    extraBodyAttrs: `data-conv-id="${escHtml(convId)}"`,
  });
}
