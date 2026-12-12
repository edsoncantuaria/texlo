import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderTemplatesPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Templates da Meta</h1>
        <p class="page-sub">Modelos aprovados para iniciar conversas fora da janela de 24 horas ou disparar campanhas.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn" id="btn-sync-meta">Sincronizar com a Meta</button>
        <button type="button" class="btn btn-primary" id="btn-novo-tpl">Novo template</button>
      </div>
    </div>

    <div class="filter-pills" id="tpl-filtros"></div>
    <section class="grid-3 stagger" id="tpl-grid"></section>
  </main>

  <div class="modal-scrim" id="modal-tpl" role="dialog" aria-modal="true" aria-labelledby="modal-tpl-t">
    <div class="modal" style="max-width:600px">
      <div class="modal-head">
        <h2 id="modal-tpl-t">Novo template</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <div class="grid-2" style="gap:12px">
        <div class="field" id="f-tpl-nome">
          <label for="tpl-nome">Nome do template</label>
          <input id="tpl-nome" class="mono" type="text" placeholder="ex: aviso_entrega_bairro">
          <span class="err-msg" id="err-tpl-nome">Informe um nome em minúsculas e underline.</span>
        </div>
        <div class="field">
          <label for="tpl-cat">Categoria Meta</label>
          <select id="tpl-cat">
            <option value="Utilidade">Utilidade</option>
            <option value="Marketing">Marketing</option>
            <option value="Autenticação">Autenticação</option>
          </select>
        </div>
      </div>
      <div class="field" id="f-tpl-corpo">
        <label for="tpl-corpo">Corpo da mensagem (use {{1}}, {{2}}...)</label>
        <textarea id="tpl-corpo" placeholder="Olá {{1}}, seu pedido #{{2}} está pronto para retirada."></textarea>
        <span class="err-msg" id="err-tpl-corpo">Escreva o texto do template com variáveis em sequência.</span>
      </div>
      <div class="field" id="f-tpl-exemplos">
        <label for="tpl-exemplos">Exemplos das variáveis (separe com |)</label>
        <input id="tpl-exemplos" type="text" placeholder="Ana | 1842">
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:6px">Prévia ao vivo</div>
        <div style="padding:14px;background:var(--folha-2);border-radius:10px;border:1px solid var(--linha)">
          <div class="bolha bolha-minha" id="tpl-previa-live"></div>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Cancelar</button>
        <button type="button" class="btn btn-primary" id="btn-salvar-tpl">Enviar para aprovação</button>
      </div>
    </div>
  </div>`;

  return renderAppShell({
    titulo: 'Templates',
    paginaAtiva: 'templates',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/templates.js',
  });
}
