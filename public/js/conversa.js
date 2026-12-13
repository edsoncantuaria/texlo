(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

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
    if (rC.ok) conv = rC.conversas.find((x) => x.id === convId) || rC.conversas[0];
    if (rT.ok) templates = (rT.templates || []).filter((t) => t.status === 'aprovado');
    if (rA.ok) respostas = rA.respostasRapidas || [];
    renderTudo();
  }

  function renderTopo() {
    if (!conv) return;
    document.getElementById('det-nome').textContent = conv.contato;
    document.getElementById('det-tel').textContent = conv.telefone;
    document.getElementById('det-chip').innerHTML = V.chipStatus(conv.status);
    document.getElementById('det-toggle-status').textContent =
      conv.status === 'resolvida' ? 'Reabrir conversa' : 'Resolver conversa';

    const sel = document.getElementById('det-transf');
    sel.innerHTML = atendentesDe(conv.atendente)
      .map(
        (a) =>
          `<option value="${V.esc(a)}"${a === conv.atendente ? ' selected' : ''}>Atendente: ${V.esc(a)}</option>`,
      )
      .join('');

    const fio = document.getElementById('det-fio');
    fio.className = `fio-janela${conv.janelaUrgente ? ' urgente' : ''}`;
    fio.dataset.janelaMin = String(conv.janelaMinutos);
    fio.innerHTML = `
      <div class="fio-janela-label">
        <span>${conv.janelaAberta ? `Janela de 24h aberta · fecha em <strong class="mono" data-janela-tempo>${conv.janelaRestante}</strong>` : 'Janela de 24h encerrada — envie um template aprovado pela Meta'}</span>
      </div>
      <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(${V.janelaScale(conv.janelaPct)})"></div></div>`;
  }

  function renderMsgs() {
    if (!conv) return;
    const el = document.getElementById('det-msgs');
    el.innerHTML = conv.mensagens
      .map((m) => {
        if (m.de === 'nota') {
          return `<div class="bolha-row sistema"><div class="bolha bolha-nota"><strong>Nota interna:</strong> ${V.esc(m.texto)}<div class="bolha-meta"><span>${V.esc(m.hora)}</span></div></div></div>`;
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
      const t = templates.find((x) => x.id === id) || templates[0];
      if (!t) return { tipo: 'template', texto: '' };
      const vars = Array.from(document.querySelectorAll('[data-tpl-var]')).map((el) =>
        el.value.trim(),
      );
      let txt = t.corpo;
      vars.forEach((v, i) => {
        txt = txt.replaceAll(`{{${i + 1}}}`, v || `{{${i + 1}}}`);
      });
      return { tipo: 'template', templateId: t.id, variaveis: vars, texto: txt };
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
      <div class="bolha-meta"><span>agora</span></div>
    </div>`;
  }

  function renderVariaveisTpl() {
    const id = document.getElementById('cf-tpl')?.value;
    const t = templates.find((x) => x.id === id) || templates[0];
    const varsEl = document.getElementById('cf-tpl-vars');
    if (!t || !varsEl) return;
    varsEl.innerHTML = (t.exemplos || [])
      .map(
        (ex, i) =>
          `<div class="field"><label for="var-${i + 1}">Variável {{${i + 1}}}</label><input id="var-${i + 1}" data-tpl-var="${i + 1}" type="text" value="" placeholder="${V.esc(ex)}"></div>`,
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
      box.innerHTML = `<textarea id="cf-texto" placeholder="Escreva a resposta..." ${conv && !conv.janelaAberta ? 'disabled' : ''}></textarea>`;
    } else if (tipoAtivo === 'template') {
      box.innerHTML = `
        <div class="field" style="margin-bottom:10px">
          <label for="cf-tpl">Template aprovado</label>
          <select id="cf-tpl">${templates.map((t) => `<option value="${t.id}">${V.esc(t.nome)} (${V.esc(t.categoria)})</option>`).join('')}</select>
        </div>
        <div class="grid-3" id="cf-tpl-vars" style="gap:8px"></div>`;
      document.getElementById('cf-tpl')?.addEventListener('change', renderVariaveisTpl);
      renderVariaveisTpl();
      return;
    } else {
      const lista = tipoAtivo === 'lista';
      box.innerHTML = `<div class="field" style="margin-bottom:8px"><label for="${lista ? 'cf-ltxt' : 'cf-btxt'}">${lista ? 'Título da lista' : 'Texto principal'}</label><input id="${lista ? 'cf-ltxt' : 'cf-btxt'}" type="text" maxlength="1024" placeholder="Mensagem enviada ao cliente"></div>
        <div class="grid-${lista ? '3' : '2'}" style="gap:8px"><input id="cf-b1" type="text" maxlength="${lista ? 24 : 20}" placeholder="Opção 1"><input id="cf-b2" type="text" maxlength="${lista ? 24 : 20}" placeholder="Opção 2"><input id="cf-b3" type="text" maxlength="${lista ? 24 : 20}" placeholder="Opção 3"></div>`;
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
    if (titulo) titulo.textContent = ehPrevia ? 'Prévia como o cliente vê' : 'Respostas rápidas';
    document.getElementById('drawer-secao-rr').hidden = ehPrevia;
    document.getElementById('drawer-secao-previa').hidden = !ehPrevia;
    if (ehPrevia) atualizarPrevia();
    drawer.classList.add('aberto');
    drawer.setAttribute('aria-hidden', 'false');
    document.getElementById('btn-ver-rr')?.setAttribute('aria-expanded', String(!ehPrevia));
    document.getElementById('btn-ver-previa')?.setAttribute('aria-expanded', String(ehPrevia));
  }

  function fecharDrawer() {
    const drawer = document.getElementById('composer-drawer');
    if (!drawer) return;
    drawer.classList.remove('aberto');
    drawer.setAttribute('aria-hidden', 'true');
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
          <strong>${V.esc(r.titulo)}</strong><span class="mono" style="font-size:12px;color:var(--realce)">${V.esc(r.atalho)}</span>
        </div>
        <div class="muted" style="font-size:13px">${V.esc(r.texto)}</div>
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
        V.toast('Resposta rápida aplicada.');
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
      await V.api(`/api/conversas/${convId}`, {
        method: 'PATCH',
        body: JSON.stringify({ atendente: e.target.value }),
      });
      V.toast(`Conversa transferida para ${e.target.value}.`);
    });
    document.getElementById('det-toggle-status')?.addEventListener('click', async () => {
      if (!conv) return;
      const prox = conv.status === 'resolvida' ? 'aberta' : 'resolvida';
      await V.api(`/api/conversas/${convId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: prox }),
      });
      V.toast(prox === 'resolvida' ? 'Conversa resolvida.' : 'Conversa reaberta.');
      await carregar();
    });
    document.getElementById('det-enviar')?.addEventListener('click', async () => {
      const p = obterPayload();
      const r = await V.api(`/api/conversas/${convId}/mensagens`, {
        method: 'POST',
        body: JSON.stringify(p),
      });
      if (!r.ok) {
        V.toast(r.erro || 'Erro ao enviar mensagem.', 'err');
        return;
      }
      V.toast('Mensagem enviada.');
      await carregar();
    });
    carregar();
  });
})();
