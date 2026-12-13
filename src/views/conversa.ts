import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { escHtml, renderAppShell } from './layout';

const ICON_SEND =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';

export function renderConversaPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
  convId: string;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div class="conv-head-left">
        <a class="back-link" href="/inbox">← Voltar ao inbox</a>
        <div class="conv-head-title">
          <h1 id="det-nome">Conversa</h1>
          <span class="mono muted conv-head-tel" id="det-tel"></span>
          <span id="det-chip"></span>
        </div>
      </div>
      <div class="page-actions">
        <select id="det-transf" aria-label="Transferir atendente" style="width:auto"></select>
        <button type="button" class="btn btn-primary" id="det-toggle-status">Resolver conversa</button>
      </div>
    </div>

    <div class="card" style="padding:14px 20px">
      <div class="fio-janela" id="det-fio"></div>
    </div>

    <section class="conv-deep">
      <div class="card" style="padding:0;overflow:hidden">
        <div class="chat-messages" id="det-msgs" style="max-height:420px;background:var(--folha-2)"></div>
        <div class="chat-composer" style="padding:16px">
          <div class="field" style="margin-bottom:10px;max-width:280px">
            <label for="cf-tipo">Tipo de mensagem</label>
            <select id="cf-tipo">
              <option value="texto">Texto</option>
              <option value="template">Template</option>
              <option value="botoes">Botões</option>
              <option value="lista">Lista</option>
            </select>
          </div>
          <div id="composer-fields"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap">
            <span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="info-wrap">
                <button type="button" class="info-btn" aria-label="Sobre o estado da mensagem" aria-expanded="false">i</button>
                <span class="info-pop">
                  <strong>Estado da mensagem</strong>
                  Estado atualizado pelo webhook: enviada → entregue → lida, ou falha.
                  <button type="button" class="btn btn-sm info-pop-close">Entendi</button>
                </span>
              </span>
              <button type="button" class="btn btn-sm btn-ghost" id="btn-ver-rr" aria-expanded="false" aria-controls="composer-drawer">Respostas rápidas</button>
              <button type="button" class="btn btn-sm btn-ghost" id="btn-ver-previa" aria-expanded="false" aria-controls="composer-drawer">Prévia</button>
            </span>
            <button type="button" class="btn btn-send-ghost" id="det-enviar">${ICON_SEND}<span>Enviar mensagem</span></button>
          </div>
        </div>
      </div>

    </section>

    <aside class="inbox-info-col contato-drawer" id="composer-drawer" aria-label="Respostas e prévia" aria-hidden="true">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
        <strong id="composer-drawer-titulo" style="font-size:15px">Respostas rápidas</strong>
        <button type="button" class="btn btn-ghost btn-sm" id="btn-fechar-drawer" aria-label="Fechar painel">Fechar</button>
      </div>
      <div id="drawer-secao-rr" style="display:flex;flex-direction:column;gap:8px">
        <div id="det-rr" style="display:flex;flex-direction:column;gap:8px"></div>
      </div>
      <div id="drawer-secao-previa" hidden>
        <div id="det-previa" style="padding:12px;background:var(--folha-2);border-radius:10px;border:1px solid var(--linha)"></div>
      </div>
    </aside>
  </main>`;

  return renderAppShell({
    titulo: 'Conversa detalhada',
    paginaAtiva: 'inbox',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/conversa.js',
    extraBodyAttrs: `data-conv-id="${escHtml(opts.convId)}"`,
  });
}
