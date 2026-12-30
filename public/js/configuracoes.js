(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let cfg = null;
  let eventos = [];

  async function carregar() {
    const corpo = document.getElementById('wh-tbody');
    if (!eventos.length) V.estado(corpo, { tipo: 'carregando' });
    const [rCfg, rWh] = await Promise.all([V.api('/api/configuracoes'), V.api('/api/webhooks')]);
    if (!rCfg.ok || !rWh.ok) V.erroArea(corpo, rCfg.erro || rWh.erro, carregar);
    if (rCfg.ok) {
      cfg = rCfg.configuracao;
      document.getElementById('cfg-token').value = cfg.tokenMascarado;
      document.getElementById('cfg-phone-id').value = cfg.phoneNumberId;
      document.getElementById('cfg-num-sim').textContent = cfg.numeroConectado || t('cfg.nao_verificado');
      document.getElementById('cfg-wh-url').value = cfg.webhookUrl;
      document.getElementById('cfg-wh-sec').value = cfg.webhookSegredoMascarado;
      const chip = document.getElementById('cfg-cred-chip');
      const completo = cfg.variaveisAusentes.length === 0;
      chip.className = `chip ${completo ? 'chip-ok' : 'chip-erro'}`;
      chip.textContent = completo ? t('cfg.configuradas') : t('cfg.faltam', { n: cfg.variaveisAusentes.length });
    }
    if (rWh.ok) {
      eventos = rWh.eventos || [];
      renderEventos();
    }
  }

  function renderEventos() {
    const ultimo = document.getElementById('wh-ultimo');
    if (ultimo && eventos[0]) ultimo.textContent = eventos[0].horaLabel;
    const falhas = eventos.filter((e) => e.statusHttp !== 200).length;
    const chipWh = document.getElementById('wh-status-chip');
    if (chipWh && eventos.length) {
      chipWh.className = `chip ${falhas ? 'chip-erro' : 'chip-ok'}`;
      chipWh.textContent = t('cfg.falhas', { n: falhas });
    }
    document.getElementById('wh-total-evts').textContent = t('cfg.total', { n: eventos.length });
    const tbody = document.getElementById('wh-tbody');
    tbody.innerHTML = eventos
      .map(
        (e) => `<tr>
        <td class="mono">${V.esc(e.id)}</td>
        <td class="mono">${V.esc(e.tipo)}</td>
        <td>${V.esc(e.origem)}</td>
        <td><span class="chip ${e.statusHttp === 200 ? 'chip-ok' : 'chip-erro'}">${e.statusHttp} ${e.statusHttp === 200 ? 'OK' : 'ERR'}</span></td>
        <td class="mono muted">${e.latenciaMs} ms</td>
        <td class="r mono">${V.esc(e.horaLabel)}</td>
        <td class="r">
          <button type="button" class="btn btn-sm btn-ghost" data-ver-evt="${e.id}">${t('cfg.ver_payload')}</button>
          <button type="button" class="btn btn-sm btn-soft" data-reenv-evt="${e.id}">${t('cfg.reenviar')}</button>
        </td>
      </tr>`,
      )
      .join('');

    tbody.querySelectorAll('[data-ver-evt]').forEach((b) =>
      b.addEventListener('click', () => {
        const ev = eventos.find((x) => x.id === b.dataset.verEvt);
        if (!ev) return;
        const pre = document.getElementById('evt-payload-pre');
        if (pre) {
          try {
            pre.textContent = JSON.stringify(JSON.parse(ev.payloadJson), null, 2);
          } catch {
            pre.textContent = ev.payloadJson;
          }
        }
        V.abrirModal('modal-payload');
      }),
    );

    tbody.querySelectorAll('[data-reenv-evt]').forEach((b) =>
      b.addEventListener('click', async () => {
        const r = await V.api(`/api/webhooks/${b.dataset.reenvEvt}/reenviar`, { method: 'POST' });
        if (!r.ok) {
          V.toast(r.erro || t('cfg.erro_reenviar'), 'err');
          return;
        }
        V.toast(t('cfg.reprocessado', { id: b.dataset.reenvEvt }));
        await carregar();
      }),
    );
    if (!eventos.length) V.estado(tbody, { tipo: 'vazio', texto: t('cfg.vazio') });
    V.ajustarTabelas();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-testar-wh')?.addEventListener('click', async () => {
      const r = await V.api('/api/webhooks/testar', { method: 'POST' });
      if (!r.ok) {
        V.toast(r.erro || t('cfg.incompleta'), 'err');
        return;
      }
      V.toast(t('cfg.ok'));
    });

    carregar();
  });
})();
