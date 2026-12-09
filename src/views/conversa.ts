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
        <div class="chat-messages" id="det-msgs" style="max-height:420px;background:var(--nevoa)"></div>
        <div class="chat-composer" style="padding:16px">
          <div class="msg-tabs" id="msg-tabs" role="tablist" aria-label="Tipo de mensagem">
            <button type="button" class="msg-tab active" data-tipo="texto">Texto</button>
            <button type="button" class="msg-tab" data-tipo="template">Template</button>
            <button type="button" class="msg-tab" data-tipo="midia">Mídia</button>
            <button type="button" class="msg-tab" data-tipo="botoes">Botões</button>
            <button type="button" class="msg-tab" data-tipo="lista">Lista</button>
          </div>
          <div id="composer-fields"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap">
            <span class="muted" style="font-size:12px">Envio simulado com ticks ✓ → ✓✓ → ✓✓ azul</span>
            <button type="button" class="btn btn-send-ghost" id="det-enviar">${ICON_SEND}<span>Enviar mensagem</span></button>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:var(--s4)">
        <div class="card">
          <div class="card-head"><h2 class="card-title">Respostas rápidas</h2></div>
          <div id="det-rr" style="display:flex;flex-direction:column;gap:8px"></div>
        </div>
        <div class="card">
          <div class="card-head"><h2 class="card-title">Prévia como o cliente vê</h2></div>
          <div id="det-previa" style="padding:12px;background:var(--nevoa);border-radius:10px;border:1px solid var(--linha)"></div>
        </div>
      </div>
    </section>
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
