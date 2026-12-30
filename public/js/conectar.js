(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let cfg = null;
  let passoAtivo = 1;

  const METAS = [
    { n: 1, getVal: (c) => c.appId, vars: ['META_APP_ID', 'META_APP_SECRET'] },
    { n: 2, getVal: (c) => c.tokenMascarado, vars: ['META_ACCESS_TOKEN'] },
    { n: 3, getVal: (c) => c.numeroConectado, vars: ['META_PHONE_NUMBER_ID'], acao: true },
    { n: 4, getVal: (c) => c.webhookUrl, vars: ['META_WEBHOOK_VERIFY_TOKEN', 'APP_URL'] },
  ];

  function render() {
    if (!cfg) return;
    const stepsEl = document.getElementById('onb-steps');
    stepsEl.innerHTML = METAS.map((m) => {
      const st = cfg.passosStatus[String(m.n)] || 'bloqueado';
      const chip =
        st === 'feito'
          ? V.chipStatus('aprovado', t('chip.feito'))
          : st === 'atual'
            ? V.chipStatus('aberta', t('chip.atual'))
            : V.chipStatus('rascunho', t('chip.pendente'));
      return `<button type="button" class="onb-step ${st}${m.n === passoAtivo ? ' atual' : ''}" data-step="${m.n}">
        <div class="onb-step-topo">
          <span class="mono muted">${t('onb.passo', { n: m.n })}</span>
          ${chip}
        </div>
        <strong>${t(`onb.p${m.n}`)}</strong>
      </button>`;
    }).join('');

    stepsEl.querySelectorAll('[data-step]').forEach((b) => {
      b.addEventListener('click', () => {
        passoAtivo = Number(b.dataset.step);
        render();
      });
    });
    renderPainel();
  }

  function renderPainel() {
    const m = METAS.find((x) => x.n === passoAtivo) || METAS[0];
    const ausentes = (cfg.variaveisAusentes || []).filter((v) => m.vars.includes(v));
    const painel = document.getElementById('onb-painel');
    painel.innerHTML = `
      <div class="card-head">
        <h2 class="card-title">${t('onb.passo', { n: m.n })} — ${t(`onb.p${m.n}`)}</h2>
        <span class="mono muted">${m.n}/4</span>
      </div>
      <p class="muted">${V.esc(t(`onb.p${m.n}_texto`))}</p>
      <div class="field" id="f-onb-input">
        <label for="onb-input">${t(`onb.p${m.n}_campo`)}</label>
        <input id="onb-input" class="mono" type="text" readonly value="${V.esc(m.getVal(cfg) || '')}" placeholder="${t('onb.ainda')}">
        <span class="err-msg" id="onb-err-msg"></span>
      </div>
      ${ausentes.length ? `<p class="muted">${t('onb.faltando')} <span class="mono">${V.esc(ausentes.join(', '))}</span></p>` : ''}
      <div class="card-foot">
        <div class="page-actions">
          ${m.acao ? `<button type="button" class="btn btn-primary" id="btn-avancar-passo">${t('onb.verificar')}</button>` : ''}
          ${m.n > 1 ? `<button type="button" class="btn" id="btn-voltar-passo">${t('onb.anterior')}</button>` : ''}
          ${m.n < 4 ? `<button type="button" class="btn" id="btn-proximo-passo">${t('onb.proximo')}</button>` : ''}
        </div>
      </div>
    `;

    document.getElementById('btn-avancar-passo')?.addEventListener('click', async () => {
      const res = await V.api('/api/conectar/verificar', { method: 'POST' });
      if (!res.ok) {
        document.getElementById('f-onb-input').classList.add('invalid');
        document.getElementById('onb-err-msg').textContent = res.erro || t('onb.erro_verificar');
        return;
      }
      cfg = res.configuracao;
      V.toast(t('onb.verificado'));
      render();
    });
    document.getElementById('btn-voltar-passo')?.addEventListener('click', () => {
      passoAtivo = Math.max(1, passoAtivo - 1);
      render();
    });
    document.getElementById('btn-proximo-passo')?.addEventListener('click', () => {
      passoAtivo = Math.min(4, passoAtivo + 1);
      render();
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const carregar = async () => {
      const painel = document.getElementById('onb-painel');
      V.estado(painel, { tipo: 'carregando' });
      const res = await V.api('/api/conectar');
      if (!res.ok) {
        V.erroArea(painel, res.erro, carregar);
        return;
      }
      cfg = res.configuracao;
      passoAtivo = cfg.passoAtual || 1;
      render();
    };
    carregar();

    document.getElementById('btn-testar-envio')?.addEventListener('click', async () => {
      const texto = document.getElementById('onb-msg').value.trim();
      const destino = document.getElementById('onb-dest').value.trim();
      const r = await V.api('/api/conectar/testar', {
        method: 'POST',
        body: JSON.stringify({ texto, destino }),
      });
      const prev = document.getElementById('onb-preview');
      if (!r.ok) {
        prev.innerHTML = `<span class="muted" role="alert">${V.esc(r.erro || t('onb.recusado'))}</span>`;
        V.toast(r.erro || t('onb.recusado'), 'err');
        return;
      }
      prev.innerHTML = `
        <div class="bolha-row minha">
          <div class="bolha bolha-minha">
            ${V.esc(texto || t('onb.mensagem_padrao'))}
            <div class="bolha-meta"><span>${t('comum.agora')}</span><span>${V.ticksHtml('enviada', true)}</span></div>
          </div>
        </div>
        <span class="muted">${V.esc(t('onb.para', { destino: r.destino, aviso: r.aviso }))}</span>
      `;
      V.toast(t('onb.aceita'));
    });
  });
})();
