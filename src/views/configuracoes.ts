import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderConfiguracoesPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Configurações da Cloud API</h1>
        <p class="page-sub">Credenciais lidas do ambiente, endpoint de webhook assinado (HMAC-SHA256) e log de eventos recebidos.</p>
      </div>
    </div>

    <section class="grid-2">
      <div class="card" style="display:flex;flex-direction:column;gap:16px">
        <div class="card-head" style="margin-bottom:0">
          <h2 class="card-title">Credenciais da Meta</h2>
          <span class="chip chip-ok" id="cfg-cred-chip">Verificando</span>
        </div>
        <div class="field">
          <label for="cfg-token">Token de acesso (somente os últimos caracteres)</label>
          <input id="cfg-token" class="mono" type="text" readonly placeholder="META_ACCESS_TOKEN não configurado">
        </div>
        <div class="field">
          <label for="cfg-phone-id">ID do número (META_PHONE_NUMBER_ID)</label>
          <input id="cfg-phone-id" class="mono" type="text" readonly placeholder="Não configurado">
        </div>
        <div class="card-foot">
          <span class="muted" style="font-size:12px">Número conectado: <strong class="mono" id="cfg-num-sim"></strong></span>
          <a class="btn btn-sm btn-soft" href="/conectar">Ver passos</a>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:16px">
        <div class="card-head" style="margin-bottom:0">
          <h2 class="card-title">Webhook de eventos</h2>
          <span class="chip chip-ok" id="wh-status-chip">Aguardando eventos</span>
        </div>
        <div class="field">
          <label for="cfg-wh-url">URL do webhook (callback na Meta)</label>
          <input id="cfg-wh-url" class="mono" type="url" readonly>
        </div>
        <div class="field">
          <label for="cfg-wh-sec">Segredo de assinatura (HMAC-SHA256)</label>
          <input id="cfg-wh-sec" class="mono" type="text" readonly placeholder="META_APP_SECRET não configurado">
        </div>
        <div class="card-foot">
          <span class="muted" style="font-size:13px">Último evento: <strong id="wh-ultimo">nenhum ainda</strong></span>
          <button type="button" class="btn btn-primary btn-sm" id="btn-testar-wh">Validar configuração</button>
        </div>
      </div>
    </section>

    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="card-head" style="margin-bottom:0"><h2 class="card-title">Número e estados</h2></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn btn-sm" href="/conectar">Conectar número</a>
        <a class="btn btn-sm" href="/estados">Estados do app</a>
      </div>
    </section>

    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="card-head" style="margin-bottom:0">
        <h2 class="card-title">Monitor e log do webhook</h2>
        <span class="mono muted" style="font-size:12px" id="wh-total-evts"></span>
      </div>
      <div class="table-wrap">
        <table class="vtable">
          <thead>
            <tr>
              <th>ID</th>
              <th>Evento</th>
              <th>Origem</th>
              <th>HTTP</th>
              <th>Latência</th>
              <th class="r">Horário</th>
              <th class="r">Ações</th>
            </tr>
          </thead>
          <tbody id="wh-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="modal-scrim" id="modal-payload" role="dialog" aria-modal="true" aria-labelledby="modal-payload-t">
    <div class="modal" style="max-width:600px">
      <div class="modal-head">
        <h2 id="modal-payload-t">Payload JSON do evento</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <pre id="evt-payload-pre" class="mono" style="background:var(--folha-2);border:1px solid var(--linha);border-radius:8px;padding:12px;overflow-x:auto;font-size:12px;margin:0"></pre>
      <div class="modal-foot">
        <button type="button" class="btn btn-primary" data-close-modal>Fechar</button>
      </div>
    </div>
  </div>`;

  return renderAppShell({
    titulo: 'Configurações',
    paginaAtiva: 'configuracoes',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/configuracoes.js',
  });
}
