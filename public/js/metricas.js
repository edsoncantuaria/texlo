(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let periodoAtual = '7d';

  async function carregar(periodo) {
    periodoAtual = periodo || '7d';
    const chart = document.getElementById('met-chart');
    V.estado(chart, { tipo: 'carregando' });
    const r = await V.api(`/api/metricas?periodo=${encodeURIComponent(periodoAtual)}`);
    if (!r.ok) {
      document.getElementById('met-periodo').textContent = '';
      V.erroArea(chart, r.erro, () => carregar(periodoAtual));
      return;
    }
    render(r.resumo, r.campanhas, r.atendentes);
  }

  function render(M, campanhas, atendentes) {
    document.getElementById('met-periodo').textContent = t('met.periodo', {
      n: M.periodoId === '30d' ? 30 : 7,
      ini: M.diario[0]?.dia ?? '',
      fim: M.diario.at(-1)?.dia ?? '',
    });
    const totalEnviadas = atendentes.reduce((s, a) => s + a.respondidas, 0);
    document.getElementById('met-total-resp').textContent = t('met.total', { n: V.fmtNum(totalEnviadas) });

    document.getElementById('met-kpis').innerHTML =
      `<p class="muted">${t('met.resumo', {
        env: V.fmtNum(M.enviadas),
        ent: V.fmtNum(M.entregues),
        pent: V.fmtPct(M.entregues, M.enviadas),
        lid: V.fmtNum(M.lidas),
        plid: V.fmtPct(M.lidas, M.entregues),
        res: V.fmtNum(M.respondidas),
        pres: V.fmtPct(M.respondidas, M.lidas),
      })}</p>`;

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
                (
                  d,
                ) => `<div class="bar-group" aria-label="${t('met.dia', { dia: d.dia, ent: V.fmtNum(d.entregues), lid: V.fmtNum(d.lidas), res: V.fmtNum(d.respondidas) })}">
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
        <td class="r num">${V.fmtPct(a.respondidas, totalEnviadas)}</td>
      </tr>`,
      )
      .join('');

    for (const id of ['met-camp-body', 'met-atend-body']) {
      const corpo = document.getElementById(id);
      if (!corpo.children.length) V.estado(corpo, { tipo: 'vazio', texto: t('met.vazio') });
    }
    V.ajustarTabelas();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('met-sel-periodo')?.addEventListener('change', (e) => {
      carregar(e.target.value);
    });
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      location.href = `/api/metricas/export.csv?periodo=${encodeURIComponent(periodoAtual)}`;
      V.toast(t('met.csv'));
    });
    carregar('7d');
  });
})();
