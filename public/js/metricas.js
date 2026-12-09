(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let periodoAtual = 'dez09';

  async function carregar(periodo) {
    periodoAtual = periodo || 'dez09';
    const r = await V.api(`/api/metricas?periodo=${encodeURIComponent(periodoAtual)}`);
    if (!r.ok) return;
    render(r.resumo, r.campanhas, r.atendentes);
  }

  function render(M, campanhas, atendentes) {
    document.getElementById('met-periodo').textContent =
      `Período: ${M.periodoLabel} · Pizzaria Forno Alto (dados de demonstração).`;
    document.getElementById('met-total-resp').textContent = `Total: ${V.fmtNum(M.respondidas)}`;

    document.getElementById('met-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Enviadas ${V.ticksHtml('enviada')}</div><div class="kpi-val">${V.fmtNum(M.enviadas)}</div><div class="kpi-sub">Total no período</div></div>
      <div class="kpi"><div class="kpi-label">Entregues ${V.ticksHtml('entregue')}</div><div class="kpi-val">${V.fmtNum(M.entregues)}</div><div class="kpi-sub">${M.taxaEntrega} das enviadas</div></div>
      <div class="kpi"><div class="kpi-label">Lidas ${V.ticksHtml('lida')}</div><div class="kpi-val">${V.fmtNum(M.lidas)}</div><div class="kpi-sub">${M.taxaLeitura} das entregues</div></div>
      <div class="kpi"><div class="kpi-label">Respondidas <span class="kpi-reply-icon" aria-hidden="true">↩</span></div><div class="kpi-val">${V.fmtNum(M.respondidas)}</div><div class="kpi-sub">${M.taxaResposta} das lidas</div></div>`;

    const pctH = (v) => `${((v / M.yMax) * 100).toFixed(2)}%`;
    const cols = M.diario.length || 1;
    document.getElementById('met-chart').innerHTML = `
      <div class="chart-yaxis" aria-hidden="true">${M.yTicks.map((v) => `<span>${V.fmtNum(v)}</span>`).join('')}</div>
      <div class="chart-main">
        <div class="chart-plot">
          <div class="chart-grid" aria-hidden="true">${M.yTicks.map(() => '<div class="chart-grid-line"></div>').join('')}</div>
          <div class="chart-bars" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))">
            ${M.diario
              .map(
                (d) => `<div class="bar-group" title="${d.dia}: ${V.fmtNum(d.entregues)} entregues, ${V.fmtNum(d.lidas)} lidas, ${V.fmtNum(d.respondidas)} respondidas">
              <div class="bar-cols">
                <div class="bar-col bar-entregue" style="height:${pctH(d.entregues)}"></div>
                <div class="bar-col bar-lida" style="height:${pctH(d.lidas)}"></div>
                <div class="bar-col bar-resp" style="height:${pctH(d.respondidas)}"></div>
              </div>
            </div>`,
              )
              .join('')}
          </div>
        </div>
        <div class="chart-xaxis" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))">
          ${M.diario.map((d) => `<span class="bar-day">${d.dia}</span>`).join('')}
        </div>
      </div>`;

    document.getElementById('met-camp-body').innerHTML = campanhas
      .map(
        (c) => `<tr>
        <td><strong>${V.esc(c.nome)}</strong></td>
        <td class="r num">${V.fmtNum(c.enviadas)}</td>
        <td class="r num">${V.fmtNum(c.entregues)}</td>
        <td class="r num">${V.fmtNum(c.lidas)}</td>
        <td class="r num">${V.fmtNum(c.respondidas)}</td>
      </tr>`,
      )
      .join('');

    document.getElementById('met-atend-body').innerHTML = atendentes
      .map(
        (a) => `<tr>
        <td><strong>${V.esc(a.nome)}</strong></td>
        <td class="mono muted" style="font-size:12px">${V.esc(a.tempoMedio)}</td>
        <td class="r num">${V.fmtNum(a.respondidas)}</td>
        <td class="r num">${V.fmtPct(a.respondidas, M.respondidas)}</td>
      </tr>`,
      )
      .join('');

    V.checkTableOverflow();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('met-sel-periodo')?.addEventListener('change', (e) => {
      carregar(e.target.value);
    });
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      location.href = `/api/metricas/export.csv?periodo=${encodeURIComponent(periodoAtual)}`;
      V.toast('Download do CSV iniciado.');
    });
    carregar('dez09');
  });
})();
