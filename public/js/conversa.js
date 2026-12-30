(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  const convId = document.body.dataset.convId || '';
  let conv = null;
  let templates = [];
  let respostas = [];
  let tipoAtivo = new URLSearchParams(location.search).get('tipo') || 'texto';
  const atendentesDe = (atual) => [
    ...new Set([document.body.dataset.usuario, atual].filter(Boolean)),
  ];

  async function carregar() {
    const [rC, rT, rA] = await Promise.all([
      V.api('/api/conversas'),
      V.api('/api/templates'),
      V.api('/api/automacoes'),
    ]);
    const msgs = document.getElementById('det-msgs');
    if (!rC.ok) {
      V.erroArea(msgs, rC.erro, carregar);
      return;
    }
    conv = rC.conversas.find((x) => x.id === convId) || null;
    if (!conv) {
      document.querySelector('#conversa-main .chat-composer').hidden = true;
      V.estado(msgs, {
        tipo: 'vazio',
        texto: t('conv.sem_conversa'),
        acao: { rotulo: t('nf.voltar'), href: '/inbox' },
      });
      return;
    }
    if (rT.ok) templates = (rT.templates || []).filter((m) => m.status === 'aprovado');
    if (rA.ok) respostas = rA.respostasRapidas || [];
    renderTudo();
  }

  function renderTopo() {
    if (!conv) return;
    document.getElementById('det-nome').textContent = conv.contato;
    document.getElementById('det-tel').textContent = conv.telefone;
    document.getElementById('det-chip').innerHTML = V.chipStatus(conv.status);
    document.getElementById('det-toggle-status').textContent =
      t(conv.status === 'resolvida' ? 'inbox.reabrir' : 'inbox.resolver');

    const sel = document.getElementById('det-transf');
    sel.innerHTML = atendentesDe(conv.atendente)
      .map(
        (a) =>
          `<option value="${V.esc(a)}"${a === conv.atendente ? ' selected' : ''}>${V.esc(t('conv.atendente', { nome: a }))}</option>`,
      )
      .join('');

    const fio = document.getElementById('det-fio');
    fio.className = `fio-janela${conv.janelaUrgente ? ' urgente' : ''}`;
    fio.dataset.janelaMin = String(conv.janelaMinutos);
    fio.innerHTML = `
      <div class="fio-janela-label">
        <span>${conv.janelaAberta ? `${t('conv.janela_aberta')} <strong class="mono" data-janela-tempo>${conv.janelaRestante}</strong>` : t('conv.janela_fechada')}</span>
      </div>
      <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(${V.janelaScale(conv.janelaPct)})"></div></div>`;
  }

  function renderMsgs() {
    if (!conv) return;
    const el = document.getElementById('det-msgs');
    el.innerHTML = conv.mensagens
      .map((m) => {
        if (m.de === 'nota') {
          return `<div class="bolha-row sistema"><div class="bolha bolha-nota"><strong>${t('conv.nota')}</strong> ${V.esc(m.texto)}<div class="bolha-meta"><span>${V.esc(m.hora)}</span></div></div></div>`;
        }
        return `<div class="bolha-row ${m.de === 'cliente' ? 'cliente' : 'minha'}">
          <div class="bolha ${m.de === 'cliente' ? 'bolha-cliente' : 'bolha-minha'}">
            ${m.midia ? `<div class="bolha-media"><span class="mono">${V.esc(m.midia)}</span></div>` : ''}
            ${V.esc(m.texto)}
            ${m.botoes ? `<div class="bolha-btns">${m.botoes.map((b) => `<span class="bolha-btn-item">${V.esc(b)}</span>`).join('')}</div>` : ''}
            <div class="bolha-meta"><span>${V.esc(m.hora)}</span>${m.de === 'minha' ? V.ticksHtml(m.estado || 'lida', Boolean(m.animando)) : ''}</div>
          </div>
        </div>`;
      })
      .join('');
    el.scrollTop = el.scrollHeight;
  }

  function obterPayload() {
    if (tipoAtivo === 'texto') {
      const v = document.getElementById('cf-texto')?.value.trim() || '';
      return { tipo: 'texto', texto: v };
    }
    if (tipoAtivo === 'template') {
      const id = document.getElementById('cf-tpl')?.value;
      const tpl = templates.find((x) => x.id === id) || templates[0];
      if (!tpl) return { tipo: 'template', texto: '' };
      const vars = Array.from(document.querySelectorAll('[data-tpl-var]')).map((el) =>
        el.value.trim(),
      );
      let txt = tpl.corpo;
      vars.forEach((v, i) => {
        txt = txt.replaceAll(`{{${i + 1}}}`, v || `{{${i + 1}}}`);
      });
      return { tipo: 'template', templateId: tpl.id, variaveis: vars, texto: txt };
    }
    const opcoes = ['cf-b1', 'cf-b2', 'cf-b3']
      .map((id) => document.getElementById(id)?.value.trim() || '')
      .filter(Boolean);
    if (tipoAtivo === 'botoes') {
      return {
        tipo: 'botoes',
        texto: document.getElementById('cf-btxt')?.value.trim() || '',
        botoes: opcoes,
      };
    }
    return {
      tipo: 'lista',
      texto: document.getElementById('cf-ltxt')?.value.trim() || '',
      botoes: opcoes,
    };
  }

  function atualizarPrevia() {
    const p = obterPayload();
    const box = document.getElementById('det-previa');
    if (!box) return;
    box.innerHTML = `<div class="bolha bolha-minha">
      ${V.esc(p.texto)}
      ${p.botoes ? `<div class="bolha-btns">${p.botoes.map((b) => `<span class="bolha-btn-item">${V.esc(b)}</span>`).join('')}</div>` : ''}
      <div class="bolha-meta"><span>${t('comum.agora')}</span></div>
    </div>`;
  }

  function renderVariaveisTpl() {
    const id = document.getElementById('cf-tpl')?.value;
    const tpl = templates.find((x) => x.id === id) || templates[0];
    const varsEl = document.getElementById('cf-tpl-vars');
    if (!tpl || !varsEl) return;
    varsEl.innerHTML = (tpl.exemplos || [])
      .map(
        (ex, i) =>
          `<div class="field"><label for="var-${i + 1}">${t('conv.variavel', { v: `{{${i + 1}}}` })}</label><input id="var-${i + 1}" data-tpl-var="${i + 1}" type="text" value="" placeholder="${V.esc(ex)}"></div>`,
      )
      .join('');
    varsEl.querySelectorAll('input').forEach((el) => el.addEventListener('input', atualizarPrevia));
    atualizarPrevia();
  }

  function sincronizarTipo() {
    const sel = document.getElementById('cf-tipo');
    if (!sel) return;
    if (sel.value !== tipoAtivo) sel.value = tipoAtivo;
    if (typeof sel._sincronizar === 'function') sel._sincronizar();
  }

  function renderComposer() {
    sincronizarTipo();
    const box = document.getElementById('composer-fields');
    if (tipoAtivo === 'texto') {
      box.innerHTML = `<textarea id="cf-texto" placeholder="${t('conv.resposta_ph')}" aria-label="${t('conv.resposta_ph')}" ${conv && !conv.janelaAberta ? 'disabled' : ''}></textarea>`;
    } else if (tipoAtivo === 'template') {
      if (!templates.length) {
        V.estado(box, { tipo: 'vazio', texto: t('conv.sem_tpl'), acao: { rotulo: t('nav.templates'), href: '/templates' } });
        return;
      }
      box.innerHTML = `
        <div class="field" style="margin-bottom:10px">
          <label for="cf-tpl">${t('conv.tpl_aprovado')}</label>
          <select id="cf-tpl">${templates.map((m) => `<option value="${m.id}">${V.esc(m.nome)} (${V.esc(t(`categoria.${m.categoria}`))})</option>`).join('')}</select>
        </div>
        <div class="grid-3" id="cf-tpl-vars" style="gap:8px"></div>`;
      document.getElementById('cf-tpl')?.addEventListener('change', renderVariaveisTpl);
      renderVariaveisTpl();
      return;
    } else {
      const lista = tipoAtivo === 'lista';
      box.innerHTML = `<div class="field" style="margin-bottom:8px"><label for="${lista ? 'cf-ltxt' : 'cf-btxt'}">${t(lista ? 'conv.titulo_lista' : 'conv.texto_principal')}</label><input id="${lista ? 'cf-ltxt' : 'cf-btxt'}" type="text" maxlength="1024" placeholder="${t('conv.texto_ph')}"></div>
        <div class="grid-${lista ? '3' : '2'}" style="gap:8px"><input id="cf-b1" type="text" maxlength="${lista ? 24 : 20}" placeholder="${t('conv.opcao', { n: 1 })}" aria-label="${t('conv.opcao', { n: 1 })}"><input id="cf-b2" type="text" maxlength="${lista ? 24 : 20}" placeholder="${t('conv.opcao', { n: 2 })}" aria-label="${t('conv.opcao', { n: 2 })}"><input id="cf-b3" type="text" maxlength="${lista ? 24 : 20}" placeholder="${t('conv.opcao', { n: 3 })}" aria-label="${t('conv.opcao', { n: 3 })}"></div>`;
    }
    box
      .querySelectorAll('input,select,textarea')
      .forEach((el) => el.addEventListener('input', atualizarPrevia));
    atualizarPrevia();
  }

  function abrirDrawer(secao) {
    const drawer = document.getElementById('composer-drawer');
    if (!drawer) return;
    const titulo = document.getElementById('composer-drawer-titulo');
    const ehPrevia = secao === 'previa';
    if (titulo) titulo.textContent = t(ehPrevia ? 'conv.previa_titulo' : 'inbox.rapidas');
    document.getElementById('drawer-secao-rr').hidden = ehPrevia;
    document.getElementById('drawer-secao-previa').hidden = !ehPrevia;
    if (ehPrevia) atualizarPrevia();
    V.painel(drawer, true);
    document.getElementById('btn-ver-rr')?.setAttribute('aria-expanded', String(!ehPrevia));
    document.getElementById('btn-ver-previa')?.setAttribute('aria-expanded', String(ehPrevia));
  }

  function fecharDrawer() {
    const drawer = document.getElementById('composer-drawer');
    if (!drawer) return;
    V.painel(drawer, false);
    document.getElementById('btn-ver-rr')?.setAttribute('aria-expanded', 'false');
    document.getElementById('btn-ver-previa')?.setAttribute('aria-expanded', 'false');
  }

  function renderRR() {
    const rrBox = document.getElementById('det-rr');
    if (!rrBox) return;
    rrBox.innerHTML = respostas
      .map(
        (
          r,
        ) => `<button type="button" class="card-soft" style="text-align:left;cursor:pointer;padding:12px" data-rr="${V.esc(r.texto)}">
        <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px">
          <strong>${V.esc(r.titulo)}</strong><span class="mono atalho">${V.esc(r.atalho)}</span>
        </div>
        <div class="muted">${V.esc(r.texto)}</div>
      </button>`,
      )
      .join('');
    rrBox.querySelectorAll('[data-rr]').forEach((b) =>
      b.addEventListener('click', () => {
        tipoAtivo = 'texto';
        renderComposer();
        fecharDrawer();
        const tx = document.getElementById('cf-texto');
        if (tx) tx.value = b.dataset.rr;
        atualizarPrevia();
        V.toast(t('conv.rapida_ok'));
      }),
    );
  }

  function renderTudo() {
    renderTopo();
    renderMsgs();
    renderComposer();
    renderRR();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('cf-tipo')?.addEventListener('change', (e) => {
      tipoAtivo = e.target.value;
      renderComposer();
    });
    document.getElementById('btn-ver-rr')?.addEventListener('click', () => abrirDrawer('rr'));
    document
      .getElementById('btn-ver-previa')
      ?.addEventListener('click', () => abrirDrawer('previa'));
    document.getElementById('btn-fechar-drawer')?.addEventListener('click', fecharDrawer);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') fecharDrawer();
    });
    document.getElementById('det-transf')?.addEventListener('change', async (e) => {
      const r = await V.api(`/api/conversas/${convId}`, {
        method: 'PATCH',
        body: JSON.stringify({ atendente: e.target.value }),
      });
      if (!r.ok) {
        V.toast(r.erro, 'err');
        return;
      }
      V.toast(t('conv.transferida', { nome: e.target.value }));
    });
    document.getElementById('det-toggle-status')?.addEventListener('click', async () => {
      if (!conv) return;
      const prox = conv.status === 'resolvida' ? 'aberta' : 'resolvida';
      const r = await V.api(`/api/conversas/${convId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: prox }),
      });
      if (!r.ok) {
        V.toast(r.erro, 'err');
        return;
      }
      V.toast(t(prox === 'resolvida' ? 'conv.resolvida' : 'inbox.reaberta_toast'));
      await carregar();
    });
    document.getElementById('det-enviar')?.addEventListener('click', async () => {
      const p = obterPayload();
      const r = await V.api(`/api/conversas/${convId}/mensagens`, {
        method: 'POST',
        body: JSON.stringify(p),
      });
      if (!r.ok) {
        V.toast(r.erro || t('conv.erro_envio'), 'err');
        return;
      }
      V.toast(t('inbox.enviada_toast'));
      await carregar();
    });
    carregar();
  });
})();
