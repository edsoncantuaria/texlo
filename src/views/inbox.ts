import { icone } from './icons';
import { renderAppShell, type ContextoShell } from './layout';

export function renderInboxPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const botaoIcone = (id: string, svg: string, rotulo: string): string =>
    `<button type="button" class="composer-icon-btn" id="${id}" aria-label="${rotulo}">${svg}</button>`;
  const bodyHtml = `<main class="inbox-wrap" id="inbox-wrap">
    <section class="inbox-col inbox-list-col" aria-label="${t('inbox.lista')}">
      <div class="inbox-filters">
        <input type="search" id="inbox-busca" placeholder="${t('inbox.buscar')}" aria-label="${t('inbox.buscar_rotulo')}">
        <div class="filtro-combo" id="inbox-filtros"></div>
      </div>
      <div class="conv-list" id="conv-list"></div>
    </section>

    <section class="inbox-col inbox-chat-col" aria-label="${t('inbox.mensagens')}">
      <div class="chat-head" id="chat-head"></div>
      <div class="chat-messages" id="chat-messages"></div>
      <div class="chat-composer">
        <div class="janela-fechada-bar" id="inbox-janela-aviso" hidden>
          <span>${t('inbox.janela_aviso')}</span>
          <a class="btn btn-sm btn-soft" id="btn-abrir-tpl-janela" href="/inbox">${t('inbox.escolher_tpl')}</a>
        </div>
        <div class="rr-popup" id="rr-popup" role="listbox" aria-label="${t('inbox.rapidas')}"></div>
        <div class="composer-tools">
          <div class="composer-icons">
            ${botaoIcone('btn-inserir-tpl', icone('templates'), t('inbox.inserir_tpl'))}
            ${botaoIcone('btn-inserir-nota', icone('nota'), t('inbox.nota'))}
          </div>
          <a class="btn btn-sm btn-ghost" id="link-conversa-detalhe" href="/inbox">${t('inbox.tela_cheia')}</a>
        </div>
        <div class="composer-row">
          <textarea id="inbox-input" rows="2" placeholder="${t('inbox.placeholder')}" aria-label="${t('inbox.mensagem')}"></textarea>
          <button type="button" class="btn btn-primary" id="btn-enviar-msg" aria-label="${t('inbox.enviar_rotulo')}">${icone('enviar')}<span>${t('inbox.enviar')}</span></button>
        </div>
      </div>
    </section>

    <aside class="inbox-info-col contato-drawer" id="contato-painel" aria-label="${t('inbox.painel')}" aria-hidden="true" inert></aside>
  </main>`;

  return renderAppShell(ctx, {
    titulo: t('nav.inbox'),
    paginaAtiva: 'inbox',
    bodyHtml,
    scripts: ['/js/inbox-contato.js', '/js/inbox.js'],
  });
}
