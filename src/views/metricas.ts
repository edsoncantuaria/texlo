import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderMetricasPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Métricas de entrega e leitura</h1>
        <p class="page-sub" id="met-periodo">Período: 01 a 09 dez 2026 · Pizzaria Forno Alto (dados de demonstração).</p>
      </div>
      <div class="page-actions">
        <select id="met-sel-periodo" class="period-select" aria-label="Selecionar período">
          <option value="dez09" selected>01–09 dez 2026 (9 dias)</option>
          <option value="7d">Últimos 7 dias (03–09 dez)</option>
          <option value="30d">Últimos 30 dias (nov–dez)</option>
        </select>
        <button type="button" class="btn" id="btn-export-csv">Exportar CSV</button>
      </div>
    </div>

    <section class="grid-4" id="met-kpis"></section>

    <section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="card-head" style="margin-bottom:0">
        <h2 class="card-title">Entregues, lidas e respondidas por dia</h2>
        <div style="display:flex;gap:14px;font-size:12px;flex-wrap:wrap">
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:2px;background:var(--linha-forte)"></span>Entregues</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:2px;background:var(--visto)"></span>Lidas</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:2px;background:var(--tinta)"></span>Respondidas</span>
        </div>
      </div>
      <div class="chart-frame" id="met-chart" aria-label="Gráfico de barras por dia"></div>
      <div class="card-foot">
        <span class="mono muted" style="font-size:12px">Fonte: D1 metricas_diarias</span>
      </div>
    </section>

    <section class="grid-2">
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="card-head" style="margin-bottom:0"><h2 class="card-title">Desempenho por campanha</h2></div>
        <div class="table-wrap">
          <table class="vtable">
            <thead>
              <tr>
                <th>Campanha</th>
                <th class="r">Enviadas</th>
                <th class="r">Entregues</th>
                <th class="r">Lidas</th>
                <th class="r">Resp.</th>
              </tr>
            </thead>
            <tbody id="met-camp-body"></tbody>
          </table>
        </div>
      </div>

      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="card-head" style="margin-bottom:0">
          <h2 class="card-title">Respondidas por atendente</h2>
          <span class="mono muted" style="font-size:12px" id="met-total-resp"></span>
        </div>
        <div class="table-wrap">
          <table class="vtable">
            <thead>
              <tr>
                <th>Atendente</th>
                <th>Tempo médio</th>
                <th class="r">Respondidas</th>
                <th class="r">Participação</th>
              </tr>
            </thead>
            <tbody id="met-atend-body"></tbody>
          </table>
        </div>
      </div>
    </section>
  </main>`;

  return renderAppShell({
    titulo: 'Métricas',
    paginaAtiva: 'metricas',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/metricas.js',
  });
}
