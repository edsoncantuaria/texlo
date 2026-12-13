import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderAutomacoesPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Automações e chatbot</h1>
        <p class="page-sub">Respostas rápidas, aviso fora de horário e fluxo que transfere para humano com contexto.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-nova-aut">Nova automação</button>
      </div>
    </div>

    <section class="card">
      <div class="card-head">
        <div>
          <h2 class="card-title">Fluxo de triagem de pedidos</h2>
          <p class="muted" style="font-size:13px;margin-top:2px">Quando o cliente escreve pela primeira vez, o bot coleta o assunto e entrega ao atendente.</p>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span id="fluxo-status-chip"></span>
          <button type="button" class="btn btn-sm" id="btn-toggle-fluxo">Desativar fluxo</button>
        </div>
      </div>

      <div class="flow-canvas" id="flow-canvas">
        <div class="flow-node trigger">
          <span class="mono" style="font-size:11px;color:var(--realce);font-weight:700">1. Gatilho</span>
          <strong>Nova mensagem recebida</strong>
          <p class="muted" style="font-size:13px">Conversa sem atendente atribuído na janela de 24h.</p>
        </div>
        <div class="flow-arrow" aria-hidden="true">→</div>
        <div class="flow-node cond">
          <span class="mono" style="font-size:11px;color:var(--texto);font-weight:700">2. Condição</span>
          <strong>Horário de atendimento</strong>
          <p class="muted" style="font-size:13px">Terça a domingo, <span class="mono">17:00 – 23:30</span>.</p>
        </div>
        <div class="flow-arrow" aria-hidden="true">→</div>
        <div class="flow-node">
          <span class="mono" style="font-size:11px;color:var(--texto-2);font-weight:700">3. Resposta</span>
          <strong>Botões de assunto</strong>
          <p class="muted" style="font-size:13px">“Fazer pedido”, “Acompanhar entrega” ou “Falar com equipe”.</p>
        </div>
        <div class="flow-arrow" aria-hidden="true">→</div>
        <div class="flow-node handoff">
          <span class="mono" style="font-size:11px;color:var(--texto);font-weight:700">4. Transferir para humano</span>
          <strong>Fila da equipe</strong>
          <p class="muted" style="font-size:13px">Atribui para a pessoa responsável mantendo todo o histórico.</p>
        </div>
      </div>
      <div id="aut-extra-list" style="display:flex;flex-direction:column;gap:8px;margin-top:12px"></div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Respostas rápidas</h2>
          <span style="display:flex;align-items:center;gap:10px">
            <span class="mono muted" style="font-size:12px" id="rr-count"></span>
            <button type="button" class="btn btn-sm" id="btn-nova-rr">Nova resposta rápida</button>
          </span>
        </div>
        <div id="rr-list" style="display:flex;flex-direction:column;gap:10px"></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2 class="card-title">Mensagem fora de horário</h2>
          <span id="fora-chip"></span>
        </div>
        <p class="muted" style="font-size:13px" id="fora-resumo"></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn" id="btn-editar-fora">Editar aviso</button>
        </div>
      </div>
    </section>
  </main>

  <div class="modal-scrim" id="modal-aut" role="dialog" aria-modal="true" aria-labelledby="modal-aut-t">
    <div class="modal">
      <div class="modal-head">
        <h2 id="modal-aut-t">Nova automação</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <div class="field"><label for="aut-nome">Nome do fluxo</label><input id="aut-nome" type="text" placeholder="Ex.: Dúvida sobre entrega"></div>
      <div class="field"><label for="aut-gatilho">Palavras-chave do gatilho (separe com |)</label><input id="aut-gatilho" class="mono" type="text" placeholder="entrega|motoboy|prazo"></div>
      <div class="field"><label for="aut-resposta">Resposta automática</label><textarea id="aut-resposta" placeholder="Mensagem enviada antes de transferir para humano..."></textarea></div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Cancelar</button>
        <button type="button" class="btn btn-primary" id="btn-salvar-aut">Salvar automação</button>
      </div>
    </div>
  </div>

  <div class="modal-scrim" id="modal-fora" role="dialog" aria-modal="true" aria-labelledby="modal-fora-t">
    <div class="modal">
      <div class="modal-head">
        <h2 id="modal-fora-t">Mensagem fora de horário</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <div class="grid-2" style="gap:12px;margin-bottom:12px">
        <div class="field"><label for="hora-ini">Início do expediente</label><input id="hora-ini" class="mono" type="time" value="17:00"></div>
        <div class="field"><label for="hora-fim">Fim do expediente</label><input id="hora-fim" class="mono" type="time" value="23:30"></div>
      </div>
      <div class="field" style="margin-bottom:14px">
        <label for="fora-msg">Resposta automática</label>
        <textarea id="fora-msg"></textarea>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Cancelar</button>
        <button type="button" class="btn" id="btn-toggle-fora">Desativar aviso</button>
        <button type="button" class="btn btn-primary" id="btn-salvar-fora">Salvar aviso</button>
      </div>
    </div>
  </div>

  <div class="modal-scrim" id="modal-rr" role="dialog" aria-modal="true" aria-labelledby="modal-rr-t">
    <div class="modal">
      <div class="modal-head">
        <h2 id="modal-rr-t">Nova resposta rápida</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>Fechar</button>
      </div>
      <div class="field"><label for="rr-atalho">Atalho</label><input id="rr-atalho" class="mono" type="text" placeholder="/entrega"></div>
      <div class="field"><label for="rr-titulo">Título</label><input id="rr-titulo" type="text" placeholder="Taxa de entrega por bairro"></div>
      <div class="field"><label for="rr-texto">Texto</label><textarea id="rr-texto" placeholder="Texto que será inserido no inbox..."></textarea></div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>Cancelar</button>
        <button type="button" class="btn btn-primary" id="btn-salvar-rr">Salvar atalho</button>
      </div>
    </div>
  </div>`;

  return renderAppShell({
    titulo: 'Automações',
    paginaAtiva: 'automacoes',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/automacoes.js',
  });
}
