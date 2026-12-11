(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let campanhas = [];
  let cancelarAlvoId = '';
  let optInCount = 0;

  async function carregar() {
    const [rC, rT] = await Promise.all([V.api('/api/campanhas'), V.api('/api/templates')]);
    if (rC.ok) {
      campanhas = rC.campanhas || [];
      optInCount = rC.optInCount || 0;
      const lista = document.getElementById('camp-lista');
      if (lista) lista.innerHTML = `<option value="${optInCount}">Contatos com opt-in (${V.fmtNum(optInCount)})</option>`;
    }
    if (rT.ok) {
      // Campanhas não preenchem variáveis: só templates aprovados sem {{n}} são elegíveis.
      const aprov = (rT.templates || []).filter(
        (t) => t.status === 'aprovado' && !/\{\{\d+\}\}/.test(t.corpo),
      );
      const sel = document.getElementById('camp-tpl');
      if (sel) {
        sel.innerHTML = aprov.length
          ? aprov.map((t) => `<option value="${V.esc(t.nome)}">${V.esc(t.nome)}</option>`).join('')
          : '<option value="">Nenhum template aprovado sem variáveis</option>';
      }
    }
    render();
  }

  function atualizarRevisao() {
    const elC = document.getElementById('camp-rev-contatos');
    if (elC) elC.textContent = `${V.fmtNum(optInCount)} destinatários com opt-in`;
  }

  function render() {
    const totEnv = campanhas.reduce((s, c) => s + c.enviadas, 0);
    const totEnt = campanhas.reduce((s, c) => s + c.entregues, 0);
    const totLid = campanhas.reduce((s, c) => s + c.lidas, 0);
    const totRes = campanhas.reduce((s, c) => s + c.respondidas, 0);

    document.getElementById('camp-kpis').innerHTML = `
      <div class="kpi"><div class="kpi-label">Enviadas em campanhas</div><div class="kpi-val">${V.fmtNum(totEnv)}</div><div class="kpi-sub">${campanhas.length} campanhas no período</div></div>
      <div class="kpi"><div class="kpi-label">Entregues</div><div class="kpi-val">${V.fmtNum(totEnt)}</div><div class="kpi-sub">${V.fmtPct(totEnt, totEnv)} de entrega</div></div>
      <div class="kpi"><div class="kpi-label">Lidas</div><div class="kpi-val">${V.fmtNum(totLid)}</div><div class="kpi-sub">${V.fmtPct(totLid, totEnt)} das entregues</div></div>
      <div class="kpi"><div class="kpi-label">Respondidas</div><div class="kpi-val">${V.fmtNum(totRes)}</div><div class="kpi-sub">${V.fmtPct(totRes, totLid)} das lidas</div></div>`;

    const tbody = document.getElementById('camp-tbody');
    tbody.innerHTML = campanhas
      .map(
        (c) => `<tr>
        <td><strong>${V.esc(c.nome)}</strong><div class="mono muted" style="font-size:12px">${V.esc(c.template)}</div></td>
        <td>${V.chipStatus(c.status)}</td>
        <td class="mono" style="font-size:12px">${V.esc(c.data)}</td>
        <td class="r num">${c.enviadas ? V.fmtNum(c.enviadas) : '—'}</td>
        <td class="r num">${c.entregues ? V.fmtNum(c.entregues) : '—'}</td>
        <td class="r num">${c.lidas ? V.fmtNum(c.lidas) : '—'}</td>
        <td class="r num">${c.respondidas ? V.fmtNum(c.respondidas) : '—'}</td>
        <td class="r">
          ${
            c.status === 'agendada'
              ? `<button type="button" class="btn btn-sm btn-danger-outline" data-cancelar="${c.id}" data-nome="${V.esc(c.nome)}">Cancelar</button>`
              : `<button type="button" class="btn btn-sm btn-ghost" data-rel="${c.id}">Ver resumo</button>`
          }
        </td>
      </tr>`,
      )
      .join('');

    tbody.querySelectorAll('[data-cancelar]').forEach((b) =>
      b.addEventListener('click', () => {
        cancelarAlvoId = b.dataset.cancelar;
        const lbl = document.getElementById('cancel-camp-nome');
        if (lbl) lbl.textContent = b.dataset.nome;
        V.abrirModal('modal-cancelar-camp');
      }),
    );

    tbody.querySelectorAll('[data-rel]').forEach((b) =>
      b.addEventListener('click', () => {
        const c = campanhas.find((x) => x.id === b.dataset.rel);
        if (c) V.toast(`${c.nome}: ${V.fmtNum(c.lidas)} lidas e ${V.fmtNum(c.respondidas)} respostas.`);
      }),
    );
    V.checkTableOverflow();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('camp-lista')?.addEventListener('change', atualizarRevisao);
    document.getElementById('btn-nova-camp')?.addEventListener('click', () => {
      atualizarRevisao();
      V.abrirModal('modal-camp');
    });

    document.getElementById('btn-agendar-camp')?.addEventListener('click', async () => {
      const nome = document.getElementById('camp-nome').value.trim();
      const selLista = document.getElementById('camp-lista');
      const r = await V.api('/api/campanhas', {
        method: 'POST',
        body: JSON.stringify({
          nome,
          templateNome: document.getElementById('camp-tpl').value,
          listaNome: selLista.selectedOptions[0]?.text || 'Clientes com opt-in',
          destinatariosEstimados: Number(selLista.value),
          agendadaPara: document.getElementById('camp-data').value.trim(),
        }),
      });
      if (!r.ok) {
        document.getElementById('f-camp-nome').classList.add('invalid');
        document.getElementById('err-camp-nome').textContent = r.erro || 'Erro ao agendar.';
        return;
      }
      V.fecharModal('modal-camp');
      V.toast(`Campanha "${nome}" agendada para ${r.agendadaPara}.`);
      await carregar();
    });

    document.getElementById('btn-confirmar-cancelar-camp')?.addEventListener('click', async () => {
      if (!cancelarAlvoId) return;
      const r = await V.api(`/api/campanhas/${cancelarAlvoId}/cancelar`, { method: 'POST' });
      V.fecharModal('modal-cancelar-camp');
      if (!r.ok) {
        V.toast(r.erro || 'Não foi possível cancelar.', 'err');
        return;
      }
      V.toast('Agendamento da campanha cancelado.');
      await carregar();
    });

    carregar();
  });
})();
