import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderEstadosPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Estados do sistema</h1>
        <p class="page-sub">Todos os 9 estados desenhados e interativos: vazio, carregando, erro com retry, parcial, offline, sem permissão e sucesso.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-toast-demo">Disparar toast</button>
      </div>
    </div>

    <section class="grid-2">
      <article class="card">
        <div class="card-head"><h2 class="card-title">1. Vazio — primeiro uso</h2><span class="chip chip-neutro">Vazio</span></div>
        <div class="card-soft" style="text-align:center;padding:24px">
          <strong style="display:block;margin-bottom:6px">Nenhuma conversa recebida ainda</strong>
          <p class="muted" style="margin-bottom:14px">Conecte seu número comercial ou dispare uma mensagem no número simulado para ver o inbox ganhar vida.</p>
          <a class="btn btn-primary btn-sm" href="/conectar">Conectar primeiro número</a>
        </div>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">2. Vazio — filtro sem resultado</h2><span class="chip chip-neutro">Busca</span></div>
        <div class="card-soft" style="text-align:center;padding:24px">
          <strong style="display:block;margin-bottom:6px">Nenhuma conversa para “borda recheada”</strong>
          <p class="muted" style="margin-bottom:14px">Tente buscar pelo número do pedido ou limpe os filtros ativos.</p>
          <button type="button" class="btn btn-sm" id="btn-limpar-filtro-est">Limpar filtros</button>
        </div>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">3. Conclusão — inbox zerado</h2><span class="chip chip-resolvida">Tudo visto</span></div>
        <div class="card-soft" style="text-align:center;padding:24px">
          <strong style="display:block;margin-bottom:6px">Todas as conversas abertas foram respondidas</strong>
          <p class="muted">A fila da Pizzaria Forno Alto está em dia. Novas mensagens aparecerão aqui automaticamente.</p>
        </div>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">4. Carregando</h2><span class="chip chip-aberta">Sincronizando</span></div>
        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px">
          <div class="skel" style="width:60%"></div>
          <div class="skel" style="width:92%"></div>
          <div class="skel" style="width:78%"></div>
        </div>
        <button type="button" class="btn btn-sm" id="btn-sim-load">Simular carregamento</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">5. Erro de conexão com a Meta</h2><span class="chip chip-erro" id="est-err-chip">Falha 503</span></div>
        <div id="est-err-box" style="background:var(--perigo-fundo);border:1px solid #F2B8B5;border-radius:10px;padding:14px;margin-bottom:14px">
          <strong style="color:var(--perigo);display:block;margin-bottom:4px">Não foi possível alcançar a WhatsApp Cloud API</strong>
          <p style="font-size:13px;color:var(--tinta);margin-bottom:6px">A fila preservou suas mensagens. Tente reconectar agora ou informe o código ao suporte.</p>
          <span class="mono" style="font-size:12px;color:var(--perigo)">Código: VISTO-NET-503</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-retry-503">Tentar novamente</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">6. Erro de validação inline</h2><span class="chip chip-erro">Campo inválido</span></div>
        <div class="field invalid" id="est-campo-tel" style="margin-bottom:12px">
          <label for="est-tel-inp">Número do destinatário (E.164)</label>
          <input id="est-tel-inp" class="mono" type="text" value="1198765">
          <span class="err-msg">Informe DDI + DDD + número completo (ex.: +55 11 98765-0000).</span>
        </div>
        <button type="button" class="btn btn-sm" id="btn-corrigir-tel">Corrigir número</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">7. Entrega parcial</h2><span class="chip chip-aguardando" id="est-parc-chip">2 de 3 entregues</span></div>
        <p class="muted" style="margin-bottom:12px" id="est-parc-txt">Duas mensagens chegaram com sucesso; 1 destinatário estava temporariamente indisponível.</p>
        <button type="button" class="btn btn-sm btn-soft" id="btn-reenviar-parc">Reenviar 1 pendente</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">8. Offline (fila local ativa)</h2><span class="chip chip-aguardando" id="est-off-chip">Sem internet</span></div>
        <p class="muted" style="margin-bottom:12px" id="est-off-txt">Você está vendo as conversas em cache. 2 respostas estão na fila e serão enviadas ao reconectar.</p>
        <button type="button" class="btn btn-sm" id="btn-toggle-off">Simular reconexão</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">9. Sem permissão</h2><span class="chip chip-neutro">Somente admin</span></div>
        <p class="muted" style="margin-bottom:12px">Rotacionar o token de produção exige perfil de Administradora. Solicite acesso para Mariana Lopes.</p>
        <button type="button" class="btn btn-sm" disabled>Regenerar token (bloqueado)</button>
      </article>

      <article class="card">
        <div class="card-head"><h2 class="card-title">10. Sucesso — duplo check azul</h2><span class="chip chip-ok">Lida</span></div>
        <div style="padding:12px;background:var(--nevoa);border-radius:10px;border:1px solid var(--linha);margin-bottom:12px">
          <div class="bolha bolha-minha">
            Pedido #1842 entregue com sucesso. Obrigado por pedir na Forno Alto!
            <div class="bolha-meta"><span id="est-suc-lbl">Lida</span><span>17:25</span><span id="est-suc-tick"></span></div>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-replay-est">Reproduzir duplo check</button>
      </article>
    </section>
  </main>`;

  return renderAppShell({
    titulo: 'Estados do sistema',
    paginaAtiva: 'estados',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/estados.js',
  });
}
