(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let cfg = null;
  let revelado = false;
  let eventos = [];

  async function carregar() {
    const [rCfg, rWh] = await Promise.all([V.api('/api/configuracoes'), V.api('/api/webhooks')]);
    if (rCfg.ok) {
      cfg = rCfg.configuracao;
      document.getElementById('cfg-token').value = revelado ? cfg.tokenExemploCompleto : cfg.tokenMascarado;
      document.getElementById('cfg-num-sim').textContent = cfg.numeroSimulado;
      document.getElementById('cfg-wh-url').value = cfg.webhookUrl;
      document.getElementById('cfg-wh-sec').value = cfg.webhookSegredoMascarado;
    }
    if (rWh.ok) {
      eventos = rWh.eventos || [];
      renderEventos();
    }
  }

  function renderEventos() {
    document.getElementById('wh-total-evts').textContent = `${eventos.length} eventos registrados`;
    const tbody = document.getElementById('wh-tbody');
    tbody.innerHTML = eventos
      .map(
        (e) => `<tr>
        <td class="mono" style="font-size:12px">${V.esc(e.id)}</td>
        <td class="mono" style="font-size:12px">${V.esc(e.tipo)}</td>
        <td>${V.esc(e.origem)}</td>
        <td><span class="chip ${e.statusHttp === 200 ? 'chip-ok' : 'chip-erro'}">${e.statusHttp} ${e.statusHttp === 200 ? 'OK' : 'ERR'}</span></td>
        <td class="mono muted" style="font-size:12px">${e.latenciaMs} ms</td>
        <td class="r mono" style="font-size:12px">${V.esc(e.horaLabel)}</td>
        <td class="r">
          <button type="button" class="btn btn-sm btn-ghost" data-ver-evt="${e.id}">Payload</button>
          <button type="button" class="btn btn-sm btn-soft" data-reenv-evt="${e.id}">Reenviar</button>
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
        if (!V.exigirModoTeste('Reenvio de evento do webhook')) return;
        const r = await V.api(`/api/webhooks/${b.dataset.reenvEvt}/reenviar`, { method: 'POST' });
        if (!r.ok) {
          V.toast(r.erro || 'Erro ao reenviar.', 'err');
          return;
        }
        V.toast(`Evento ${b.dataset.reenvEvt} reprocessado (HTTP 200).`);
        await carregar();
      }),
    );
    V.checkTableOverflow();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-revelar-token')?.addEventListener('click', (e) => {
      if (!cfg) return;
      revelado = !revelado;
      document.getElementById('cfg-token').value = revelado ? cfg.tokenExemploCompleto : cfg.tokenMascarado;
      e.currentTarget.textContent = revelado ? 'Ocultar' : 'Revelar exemplo';
    });

    document.getElementById('btn-copiar-token')?.addEventListener('click', () => {
      const val = document.getElementById('cfg-token').value;
      if (navigator.clipboard) navigator.clipboard.writeText(val).catch(() => {});
      V.toast('Token de exemplo copiado.');
    });

    document.getElementById('btn-regen-token')?.addEventListener('click', async () => {
      if (!V.exigirModoTeste('Regeneração do token da API')) return;
      const r = await V.api('/api/configuracoes/token/regenerar', { method: 'POST' });
      if (!r.ok) {
        V.toast(r.erro || 'Erro ao regenerar token.', 'err');
        return;
      }
      revelado = false;
      document.getElementById('btn-revelar-token').textContent = 'Revelar exemplo';
      V.toast(`Novo token de exemplo gerado (${r.tokenMascarado}).`);
      await carregar();
    });

    document.getElementById('btn-testar-wh')?.addEventListener('click', async () => {
      if (!V.exigirModoTeste('Teste de entrega do webhook')) return;
      const r = await V.api('/api/webhooks/testar', { method: 'POST' });
      if (!r.ok) {
        V.toast(r.erro || 'Erro ao testar webhook.', 'err');
        return;
      }
      document.getElementById('wh-ultimo').textContent = 'agora';
      V.toast('Evento de teste entregue com HTTP 200.');
      await carregar();
    });

    document.getElementById('btn-cfg-teste')?.addEventListener('click', () => {
      V.setModo('teste');
      V.toast('Modo teste ativo.');
    });
    document.getElementById('btn-cfg-prod')?.addEventListener('click', () => V.abrirModal('modal-prod'));

    carregar();
  });
})();
