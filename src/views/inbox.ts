import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

const ICON_ATTACH =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';
const ICON_TPL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h3"/></svg>';
const ICON_NOTE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>';
const ICON_SEND =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';

export function renderInboxPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="inbox-wrap" id="inbox-wrap">
    <section class="inbox-col inbox-list-col" aria-label="Lista de conversas">
      <div class="inbox-filters">
        <input type="search" id="inbox-busca" placeholder="Buscar contato ou telefone..." aria-label="Buscar conversas">
        <div class="filter-pills" id="inbox-filtros" role="tablist" aria-label="Filtrar por status"></div>
      </div>
      <div class="conv-list" id="conv-list"></div>
    </section>

    <section class="inbox-col inbox-chat-col" aria-label="Mensagens da conversa">
      <div class="chat-head" id="chat-head"></div>
      <div class="chat-messages" id="chat-messages"></div>
      <div class="chat-composer">
        <div class="janela-fechada-bar" id="inbox-janela-aviso" style="display:none">
          <span>Janela de 24h encerrada. Envie um template aprovado pela Meta para retomar.</span>
          <a class="btn btn-sm btn-soft" id="btn-abrir-tpl-janela" href="/conversa/conv-1?tipo=template">Escolher template</a>
        </div>
        <div class="rr-popup" id="rr-popup" role="listbox" aria-label="Respostas rápidas"></div>
        <div class="composer-tools">
          <div class="composer-icons">
            <button type="button" class="composer-icon-btn" id="btn-inserir-midia" title="Anexar mídia" aria-label="Anexar mídia">${ICON_ATTACH}</button>
            <button type="button" class="composer-icon-btn" id="btn-inserir-tpl" title="Inserir template aprovado" aria-label="Inserir template aprovado">${ICON_TPL}</button>
            <button type="button" class="composer-icon-btn" id="btn-inserir-nota" title="Nota interna" aria-label="Nota interna">${ICON_NOTE}</button>
          </div>
          <a class="btn btn-sm btn-ghost" id="link-conversa-detalhe" href="/conversa/conv-1">Abrir tela cheia</a>
        </div>
        <div class="composer-row">
          <textarea id="inbox-input" rows="2" placeholder="Escreva uma resposta ou digite / para atalhos..." aria-label="Mensagem"></textarea>
          <button type="button" class="btn btn-send-ghost" id="btn-enviar-msg" aria-label="Enviar mensagem">${ICON_SEND}<span>Enviar</span></button>
        </div>
      </div>
    </section>

    <aside class="inbox-col inbox-info-col" id="contato-painel" aria-label="Dados do contato"></aside>
  </main>
  <script src="/js/inbox-contato.js"></script>`;

  return renderAppShell({
    titulo: 'Inbox',
    paginaAtiva: 'inbox',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/inbox.js',
  });
}
