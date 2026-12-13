import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderCampanhasPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Campanhas e broadcast</h1>
        <p class="page-sub">Envios em lote somente para contatos com opt-in registrado e template aprovado.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-nova-camp">Nova campanha</button>
      </div>
    </div>

    <section id="camp-kpis"></section>

    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="card-head" style="margin-bottom:0">
        <h2 class="card-title">Histórico e agendamentos</h2>
        <span class="info-wrap">
          <button type="button" class="info-btn" aria-label="Sobre campanhas e opt-in" aria-expanded="false">i</button>
          <span class="info-pop">
            <strong>Regras de disparo</strong>
            Somente contatos com opt-in ativo entram nas listas de disparo. Fluxo: rascunho → agendada → enviando → concluída.
            <button type="button" class="btn btn-sm info-pop-close">Entendi</button>
          </span>
        </span>
      </div>
      <div class="table-wrap">
        <table class="vtable">
          <thead>
            <tr>
              <th>Campanha</th>
              <th>Status</th>
              <th>Data</th>
              <th class="r">Enviadas</th>
              <th class="r">Entregues</th>
              <th class="r">Lidas</th>
              <th class="r">Respondidas</th>
              <th class="r">Ação</th>
            </tr>
          </thead>
          <tbody id="camp-tbody"></tbody>
        </table>
      </div>
    </section>
  </main>

  <div class="modal-scrim" id="modal-camp" role="dialog" aria-modal="true" aria-labelledby="modal-camp-t">
    <div class="modal" style="max-width:560px">
      <div class="modal-head">
        <h2 id="modal-camp-t">Agendar nova campanha</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <div class="field" id="f-camp-nome">
        <label for="camp-nome">Nome da campanha</label>
        <input id="camp-nome" type="text" placeholder="Ex.: Promoção de sexta">
        <span class="err-msg" id="err-camp-nome">Informe o nome da campanha.</span>
      </div>
      <div class="grid-2" style="gap:12px">
        <div class="field">
          <label for="camp-tpl">Template aprovado</label>
          <select id="camp-tpl"></select>
        </div>
        <div class="field">
          <label for="camp-lista">Lista com opt-in</label>
          <select id="camp-lista"></select>
        </div>
      </div>
      <div class="field">
        <label for="camp-data">Data e hora do disparo</label>
        <input id="camp-data" class="mono" type="text" placeholder="dd/mm/aaaa hh:mm (horário de Brasília)">
      </div>
      <div class="card-soft" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <div style="font-weight:600" id="camp-rev-contatos">0 destinatários com opt-in</div>
        </div>
        <span class="chip chip-agendada">Agendada</span>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Cancelar</button>
        <button type="button" class="btn btn-primary" id="btn-agendar-camp">Agendar campanha</button>
      </div>
    </div>
  </div>

  <div class="modal-scrim" id="modal-cancelar-camp" role="dialog" aria-modal="true" aria-labelledby="modal-cancelar-camp-t">
    <div class="modal">
      <div class="modal-head">
        <h2 id="modal-cancelar-camp-t">Cancelar campanha agendada?</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <p class="muted">A campanha <strong id="cancel-camp-nome"></strong> não será disparada e passará para o status Cancelada.</p>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Manter agendamento</button>
        <button type="button" class="btn btn-danger" id="btn-confirmar-cancelar-camp">Confirmar cancelamento</button>
      </div>
    </div>
  </div>`;

  return renderAppShell({
    titulo: 'Campanhas',
    paginaAtiva: 'campanhas',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/campanhas.js',
  });
}
