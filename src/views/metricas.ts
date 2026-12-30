import type { Chave } from '../i18n';
import { ticksHtml } from './documento';
import { renderAppShell, type ContextoShell } from './layout';

export function renderMetricasPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const th = (chave: Chave, direita = false): string =>
    `<th${direita ? ' class="r"' : ''}>${t(chave)}</th>`;
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('met.titulo')}</h1>
        <p class="page-sub" id="met-periodo">${t('comum.carregando')}</p>
      </div>
      <div class="page-actions">
        <select id="met-sel-periodo" class="period-select" aria-label="${t('met.selecionar')}">
          <option value="7d" selected>${t('met.ultimos', { n: 7 })}</option>
          <option value="30d">${t('met.ultimos', { n: 30 })}</option>
        </select>
        <button type="button" class="btn" id="btn-export-csv">${t('met.exportar')}</button>
      </div>
    </div>

    <section id="met-kpis"></section>

    <section class="card pilha">
      <div class="card-head">
        <h2 class="card-title">${t('met.por_dia')}</h2>
        <div class="legenda">
          <span>${ticksHtml(t, 'entregue')}</span>
          <span>${ticksHtml(t, 'lida')}</span>
          <span><i class="legenda-resp" aria-hidden="true"></i>${t('met.respondidas')}</span>
        </div>
      </div>
      <div class="chart-frame" id="met-chart" role="img" aria-label="${t('met.grafico')}"></div>
    </section>

    <section class="grid-2">
      <div class="card pilha">
        <div class="card-head"><h2 class="card-title">${t('met.por_campanha')}</h2></div>
        <div class="table-wrap">
          <table class="vtable">
            <thead><tr>${th('camp.col_campanha')}${th('camp.col_enviadas', true)}${th('camp.col_entregues', true)}${th('camp.col_lidas', true)}${th('met.resp', true)}</tr></thead>
            <tbody id="met-camp-body"></tbody>
          </table>
        </div>
      </div>

      <div class="card pilha">
        <div class="card-head">
          <h2 class="card-title">${t('met.por_atendente')}</h2>
          <span class="mono muted" id="met-total-resp"></span>
        </div>
        <div class="table-wrap">
          <table class="vtable">
            <thead><tr>${th('met.atendente')}${th('met.tempo')}${th('camp.col_enviadas', true)}${th('met.participacao', true)}</tr></thead>
            <tbody id="met-atend-body"></tbody>
          </table>
        </div>
      </div>
    </section>
  </main>`;

  return renderAppShell(ctx, {
    titulo: t('nav.metricas'),
    paginaAtiva: 'metricas',
    bodyHtml,
    scripts: ['/js/metricas.js'],
  });
}
