(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let cfg = null;
  let passoAtivo = 3;

  const METAS = [
    {
      n: 1,
      titulo: 'Criar app na Meta',
      desc: 'App criado no Meta for Developers com o produto WhatsApp Cloud API ativado (modo teste).',
      label: 'App ID (exemplo)',
      acao: 'Confirmar app Meta',
      getVal: (c) => c.appId,
    },
    {
      n: 2,
      titulo: 'Token de acesso',
      desc: 'Token permanente de usuário de sistema. Sem chave real, aceita o token de exemplo em MODO TESTE.',
      label: 'Token (exemplo mascarado)',
      acao: 'Validar token',
      getVal: (c) => c.tokenMascarado,
    },
    {
      n: 3,
      titulo: 'Verificar número',
      desc: 'Confirme o número comercial que aparecerá para os clientes da Pizzaria Forno Alto.',
      label: 'Número verificado (exemplo)',
      acao: 'Verificar número agora',
      getVal: (c) => c.numeroConectado,
    },
    {
      n: 4,
      titulo: 'Testar conexão',
      desc: 'Envie uma mensagem para o número simulado e confirme o retorno do webhook.',
      label: 'Webhook configurado',
      acao: 'Concluir onboarding',
      getVal: (c) => c.webhookUrl,
    },
  ];

  function render() {
    if (!cfg) return;
    const stepsEl = document.getElementById('onb-steps');
    stepsEl.innerHTML = METAS.map((m) => {
      const st = cfg.passosStatus[String(m.n)] || 'bloqueado';
      const chip =
        st === 'feito'
          ? V.chipStatus('aprovado', 'Feito')
          : st === 'atual'
            ? V.chipStatus('aberta', 'Atual')
            : V.chipStatus('rascunho', 'Bloqueado');
      return `<button type="button" class="onb-step ${st}${m.n === passoAtivo ? ' atual' : ''}" data-step="${m.n}" ${st === 'bloqueado' ? 'disabled' : ''}>
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%">
          <span class="mono muted" style="font-size:12px">Passo 0${m.n}</span>
          ${chip}
        </div>
        <strong style="font-size:15px">${m.titulo}</strong>
      </button>`;
    }).join('');

    stepsEl.querySelectorAll('[data-step]').forEach((b) => {
      b.addEventListener('click', () => {
        passoAtivo = Number(b.dataset.step);
        renderPainel();
      });
    });
    renderPainel();
  }

  function renderPainel() {
    const m = METAS.find((x) => x.n === passoAtivo) || METAS[0];
    const painel = document.getElementById('onb-painel');
    painel.innerHTML = `
      <div class="card-head">
        <h2 class="card-title">Passo 0${m.n} — ${m.titulo}</h2>
        <span class="mono muted" style="font-size:12px">${m.n}/4</span>
      </div>
      <p class="muted" style="margin-bottom:16px">${m.desc}</p>
      <div class="field" id="f-onb-input" style="margin-bottom:16px">
        <label for="onb-input">${m.label}</label>
        <input id="onb-input" class="mono" type="text" value="${V.esc(m.getVal(cfg))}">
        <span class="err-msg" id="onb-err-msg"></span>
      </div>
      <div class="card-foot">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="btn-avancar-passo">${m.acao}</button>
          ${m.n > 1 ? '<button type="button" class="btn" id="btn-voltar-passo">Passo anterior</button>' : ''}
        </div>
        <span class="chip chip-teste">MODO TESTE</span>
      </div>
    `;

    document.getElementById('btn-avancar-passo')?.addEventListener('click', async () => {
      const val = document.getElementById('onb-input').value.trim();
      const res = await V.api('/api/conectar/passo', {
        method: 'POST',
        body: JSON.stringify({ passo: m.n, valor: val }),
      });
      if (!res.ok) {
        document.getElementById('f-onb-input').classList.add('invalid');
        document.getElementById('onb-err-msg').textContent = res.erro || 'Erro ao validar passo.';
        return;
      }
      cfg = res.configuracao;
      passoAtivo = Math.min(4, m.n + 1);
      V.toast(m.n < 4 ? `Passo 0${m.n} concluído.` : 'Onboarding concluído! Número pronto em modo teste.');
      render();
    });

    document.getElementById('btn-voltar-passo')?.addEventListener('click', () => {
      passoAtivo = Math.max(1, passoAtivo - 1);
      renderPainel();
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const res = await V.api('/api/conectar');
    if (res.ok) {
      cfg = res.configuracao;
      passoAtivo = cfg.passoAtual || 3;
      render();
    }

    document.getElementById('btn-testar-envio')?.addEventListener('click', async () => {
      if (!V.exigirModoTeste('Envio de teste de conexão')) return;
      const texto = document.getElementById('onb-msg').value.trim();
      const r = await V.api('/api/conectar/testar', {
        method: 'POST',
        body: JSON.stringify({ texto }),
      });
      if (!r.ok) {
        V.toast(r.erro || 'Envio bloqueado.', 'err');
        return;
      }
      const prev = document.getElementById('onb-preview');
      prev.innerHTML = `
        <div class="bolha-row minha" style="max-width:100%">
          <div class="bolha bolha-minha">
            <span class="bolha-selo-teste">TESTE</span>${V.esc(texto)}
            <div class="bolha-meta">
              <span id="onb-tick-txt">Enviada</span><span>agora</span>
              <span id="onb-tick-svg">${V.ticksHtml('enviada', true)}</span>
            </div>
          </div>
        </div>
        <div class="bolha-row cliente" style="max-width:100%">
          <div class="bolha bolha-cliente">
            ${V.esc(r.respostaSimulada)}
            <div class="bolha-meta"><span>simulador</span></div>
          </div>
        </div>
      `;
      setTimeout(() => {
        const t = document.getElementById('onb-tick-txt');
        const s = document.getElementById('onb-tick-svg');
        if (t) t.textContent = 'Lida';
        if (s) s.innerHTML = V.ticksHtml('lida', false);
      }, 620);
      V.toast('Mensagem entregue ao número simulado.');
    });
  });
})();
