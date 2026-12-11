(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let cfg = null;
  let passoAtivo = 1;

  const METAS = [
    {
      n: 1,
      titulo: 'Criar app na Meta',
      desc: 'Crie um app em developers.facebook.com com o produto WhatsApp e copie o App ID e o App Secret (Configurações do app → Básico). Defina META_APP_ID e META_APP_SECRET no Worker.',
      label: 'App ID',
      getVal: (c) => c.appId,
      vars: ['META_APP_ID', 'META_APP_SECRET'],
    },
    {
      n: 2,
      titulo: 'Token de acesso',
      desc: 'Gere um token permanente de usuário do sistema no Gerenciador de Negócios com as permissões whatsapp_business_messaging e whatsapp_business_management. Defina META_ACCESS_TOKEN.',
      label: 'Token (mascarado)',
      getVal: (c) => c.tokenMascarado,
      vars: ['META_ACCESS_TOKEN'],
    },
    {
      n: 3,
      titulo: 'Verificar número',
      desc: 'Copie o ID do número em WhatsApp → Configuração da API e defina META_PHONE_NUMBER_ID. Depois consulte o número na Meta para confirmar nome e telefone.',
      label: 'Número verificado',
      getVal: (c) => c.numeroConectado,
      vars: ['META_PHONE_NUMBER_ID'],
      acao: 'Verificar número agora',
    },
    {
      n: 4,
      titulo: 'Webhook',
      desc: 'Em WhatsApp → Configuração, cadastre a URL abaixo como callback, informe o mesmo valor de META_WEBHOOK_VERIFY_TOKEN e assine o campo "messages". Defina também APP_URL.',
      label: 'URL do webhook',
      getVal: (c) => c.webhookUrl,
      vars: ['META_WEBHOOK_VERIFY_TOKEN', 'APP_URL'],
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
            : V.chipStatus('rascunho', 'Pendente');
      return `<button type="button" class="onb-step ${st}${m.n === passoAtivo ? ' atual' : ''}" data-step="${m.n}">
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
        <h2 class="card-title">Passo 0${m.n} — ${m.titulo}</h2>
        <span class="mono muted" style="font-size:12px">${m.n}/4</span>
      </div>
      <p class="muted" style="margin-bottom:16px">${V.esc(m.desc)}</p>
      <div class="field" id="f-onb-input" style="margin-bottom:16px">
        <label for="onb-input">${m.label}</label>
        <input id="onb-input" class="mono" type="text" readonly value="${V.esc(m.getVal(cfg) || '')}" placeholder="Ainda não configurado">
        <span class="err-msg" id="onb-err-msg"></span>
      </div>
      ${ausentes.length ? `<p class="muted" style="font-size:13px;margin-bottom:12px">Faltando no ambiente: <span class="mono">${V.esc(ausentes.join(', '))}</span></p>` : ''}
      <div class="card-foot">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${m.acao ? `<button type="button" class="btn btn-primary" id="btn-avancar-passo">${m.acao}</button>` : ''}
          ${m.n > 1 ? '<button type="button" class="btn" id="btn-voltar-passo">Passo anterior</button>' : ''}
          ${m.n < 4 ? '<button type="button" class="btn" id="btn-proximo-passo">Próximo passo</button>' : ''}
        </div>
      </div>
    `;

    document.getElementById('btn-avancar-passo')?.addEventListener('click', async () => {
      const res = await V.api('/api/conectar/verificar', { method: 'POST' });
      if (!res.ok) {
        document.getElementById('f-onb-input').classList.add('invalid');
        document.getElementById('onb-err-msg').textContent = res.erro || 'Erro ao verificar o número.';
        return;
      }
      cfg = res.configuracao;
      V.toast('Número verificado na Meta.');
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
    const res = await V.api('/api/conectar');
    if (res.ok) {
      cfg = res.configuracao;
      passoAtivo = cfg.passoAtual || 1;
      render();
    }

    document.getElementById('btn-testar-envio')?.addEventListener('click', async () => {
      const texto = document.getElementById('onb-msg').value.trim();
      const destino = document.getElementById('onb-dest').value.trim();
      const r = await V.api('/api/conectar/testar', {
        method: 'POST',
        body: JSON.stringify({ texto, destino }),
      });
      const prev = document.getElementById('onb-preview');
      if (!r.ok) {
        prev.innerHTML = `<span class="muted" style="font-size:13px" role="alert">${V.esc(r.erro || 'Envio recusado.')}</span>`;
        V.toast(r.erro || 'Envio recusado.', 'err');
        return;
      }
      prev.innerHTML = `
        <div class="bolha-row minha" style="max-width:100%">
          <div class="bolha bolha-minha">
            ${V.esc(texto || 'Olá! Conexão Visto verificada com sucesso.')}
            <div class="bolha-meta"><span>Enviada</span><span>agora</span><span>${V.ticksHtml('enviada', true)}</span></div>
          </div>
        </div>
        <span class="muted" style="font-size:12px">Para ${V.esc(r.destino)} · ${V.esc(r.aviso)}</span>
      `;
      V.toast('Mensagem aceita pela Meta.');
    });
  });
})();
