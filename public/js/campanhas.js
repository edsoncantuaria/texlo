(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let campanhas = [];
  let cancelarAlvoId = '';
  let optInCount = 0;

  async function carregar() {
    const corpo = document.getElementById('camp-tbody');
    if (!campanhas.length) V.estado(corpo, { tipo: 'carregando' });
    const [rC, rT] = await Promise.all([V.api('/api/campanhas'), V.api('/api/templates')]);
    if (!rC.ok) {
      V.erroArea(corpo, rC.erro, carregar);
      return;
    }
    campanhas = rC.campanhas || [];
    optInCount = rC.optInCount || 0;
    const lista = document.getElementById('camp-lista');
    if (lista)
      lista.innerHTML = `<option value="${optInCount}">${t('camp.opcao_lista', { n: V.fmtNum(optInCount) })}</option>`;
    if (rT.ok) {
      // Campanhas não preenchem variáveis: só templates aprovados sem {{n}} são elegíveis.
      const aprov = (rT.templates || []).filter(
        (m) => m.status === 'aprovado' && !/\{\{\d+\}\}/.test(m.corpo),
      );
      const sel = document.getElementById('camp-tpl');
      if (sel) {
        sel.innerHTML = aprov.length
          ? aprov.map((m) => `<option value="${V.esc(m.nome)}">${V.esc(m.nome)}</option>`).join('')
          : `<option value="">${t('camp.sem_tpl')}</option>`;
      }
    }
    render();
  }

  function atualizarRevisao() {
    const elC = document.getElementById('camp-rev-contatos');
    if (elC) elC.textContent = t('camp.destinatarios', { n: V.fmtNum(optInCount) });
  }

  function render() {
    const totEnv = campanhas.reduce((s, c) => s + c.enviadas, 0);
    const totEnt = campanhas.reduce((s, c) => s + c.entregues, 0);
    const totLid = campanhas.reduce((s, c) => s + c.lidas, 0);
    const totRes = campanhas.reduce((s, c) => s + c.respondidas, 0);

    document.getElementById('camp-kpis').innerHTML =
      `<p class="muted">${t('camp.resumo', {
        env: V.fmtNum(totEnv),
        ent: V.fmtNum(totEnt),
        pent: V.fmtPct(totEnt, totEnv),
        lid: V.fmtNum(totLid),
        plid: V.fmtPct(totLid, totEnt),
        res: V.fmtNum(totRes),
        pres: V.fmtPct(totRes, totLid),
        n: campanhas.length,
      })}</p>`;

    const tbody = document.getElementById('camp-tbody');
    tbody.innerHTML = campanhas
      .map(
        (c) => `<tr>
        <td><strong>${V.esc(c.nome)}</strong><div class="mono muted">${V.esc(c.template)}</div></td>
        <td>${V.chipStatus(c.status)}</td>
        <td class="mono">${V.esc(c.data)}</td>
        <td class="r num">${c.enviadas ? V.fmtNum(c.enviadas) : '—'}</td>
        <td class="r num">${c.entregues ? V.fmtNum(c.entregues) : '—'}</td>
        <td class="r num">${c.lidas ? V.fmtNum(c.lidas) : '—'}</td>
        <td class="r num">${c.respondidas ? V.fmtNum(c.respondidas) : '—'}</td>
        <td class="r">
          ${
            c.status === 'agendada'
              ? `<button type="button" class="btn btn-sm btn-danger-outline" data-cancelar="${c.id}" data-nome="${V.esc(c.nome)}">${t('comum.cancelar')}</button>`
              : `<button type="button" class="btn btn-sm btn-ghost" data-rel="${c.id}">${t('camp.ver')}</button>`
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
        if (c)
          V.toast(t('camp.toast_resumo', { nome: c.nome, lidas: V.fmtNum(c.lidas), resp: V.fmtNum(c.respondidas) }));
      }),
    );
    if (!campanhas.length) {
      V.estado(tbody, {
        tipo: 'vazio',
        texto: t('camp.vazio'),
        acao: { rotulo: t('camp.nova'), onClick: () => document.getElementById('btn-nova-camp').click() },
      });
    }
    V.ajustarTabelas();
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
          listaNome: selLista.selectedOptions[0]?.text,
          destinatariosEstimados: Number(selLista.value),
          agendadaPara: document.getElementById('camp-data').value.trim(),
        }),
      });
      if (!r.ok) {
        document.getElementById('f-camp-nome').classList.add('invalid');
        document.getElementById('err-camp-nome').textContent = r.erro || t('camp.erro_agendar');
        return;
      }
      V.fecharModal('modal-camp');
      V.toast(t('camp.agendada_toast', { nome, data: r.agendadaPara }));
      await carregar();
    });

    document.getElementById('btn-confirmar-cancelar-camp')?.addEventListener('click', async () => {
      if (!cancelarAlvoId) return;
      const r = await V.api(`/api/campanhas/${cancelarAlvoId}/cancelar`, { method: 'POST' });
      V.fecharModal('modal-cancelar-camp');
      if (!r.ok) {
        V.toast(r.erro || t('camp.erro_cancelar'), 'err');
        return;
      }
      V.toast(t('camp.cancelada_toast'));
      await carregar();
    });

    carregar();
  });
})();
