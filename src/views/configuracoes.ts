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
        <p class="page-sub">Credenciais de exemplo, endpoint de webhook assinado (HMAC-SHA256), log de entregas e guard de produção.</p>
      </div>
    </div>

    <section class="grid-2">
      <div class="card" style="display:flex;flex-direction:column;gap:16px">
        <div class="card-head" style="margin-bottom:0">
          <h2 class="card-title">Token de acesso (exemplo)</h2>
          <span class="chip chip-teste">Fictício</span>
        </div>
        <div class="field">
          <label for="cfg-token">Token permanente da Meta (marcado como exemplo)</label>
          <input id="cfg-token" class="mono" type="text" readonly>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" id="btn-revelar-token">Revelar exemplo</button>
          <button type="button" class="btn btn-sm" id="btn-copiar-token">Copiar</button>
          <button type="button" class="btn btn-sm btn-danger-outline" id="btn-regen-token">Regenerar token</button>
        </div>
        <div class="card-foot">
          <span class="muted" style="font-size:12px">Número simulado: <strong class="mono" id="cfg-num-sim"></strong></span>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-sm btn-soft" id="btn-cfg-teste">Teste</button>
            <button type="button" class="btn btn-sm btn-danger-outline" id="btn-cfg-prod">Guard produção</button>
          </div>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:16px">
        <div class="card-head" style="margin-bottom:0">
          <h2 class="card-title">Webhook de eventos</h2>
          <span class="chip chip-ok" id="wh-status-chip">0 falhas (24h)</span>
        </div>
        <div class="field">
          <label for="cfg-wh-url">URL do webhook (exemplo)</label>
          <input id="cfg-wh-url" class="mono" type="url" readonly>
        </div>
        <div class="field">
          <label for="cfg-wh-sec">Segredo de assinatura (HMAC-SHA256)</label>
          <input id="cfg-wh-sec" class="mono" type="text" readonly>
        </div>
        <div class="card-foot">
          <span class="muted" style="font-size:13px">Último evento: <strong id="wh-ultimo">há 2 min</strong></span>
          <button type="button" class="btn btn-primary btn-sm" id="btn-testar-wh">Testar entrega</button>
        </div>
      </div>
    </section>

    <section class="prod-locked" aria-label="Seção de produção trancada">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <h2 class="card-title">Credenciais de produção (trancado em APP_ENV=test)</h2>
        <span class="chip chip-erro">Bloqueado pelo guard</span>
      </div>
      <p class="muted" style="font-size:13px">Para proteger números reais, o envio em produção só é liberado fora do sandbox com variáveis de ambiente configuradas no Cloudflare Workers.</p>
      <div class="grid-2" style="gap:12px">
        <div class="field">
          <label for="prod-token-lock">META_ACCESS_TOKEN (produção)</label>
          <input id="prod-token-lock" class="mono" type="text" disabled value="Bloqueado neste ambiente sandbox">
        </div>
        <div class="field">
          <label for="prod-phone-lock">META_PHONE_NUMBER_ID (produção)</label>
          <input id="prod-phone-lock" class="mono" type="text" disabled value="Configurar apenas em produção">
        </div>
      </div>
      <div><button type="button" class="btn btn-sm" disabled>Ativar envio real (bloqueado)</button></div>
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
      <pre id="evt-payload-pre" class="mono" style="background:var(--surface-soft);border:1px solid var(--linha);border-radius:8px;padding:12px;overflow-x:auto;font-size:12px;margin:0"></pre>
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
