(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let conversas = [];
  let respostasRapidas = [];
  let filtroStatus = 'todas';
  let termoBusca = '';
  let ativaId = '';
  let modoNota = false;
  let carregado = false;

  async function carregarDados() {
    const lista = document.getElementById('conv-list');
    if (!carregado) V.estado(lista, { tipo: 'carregando' });
    const [rConv, rAut] = await Promise.all([V.api('/api/conversas'), V.api('/api/automacoes')]);
    if (!rConv.ok) {
      V.erroArea(lista, rConv.erro, carregarDados);
      return;
    }
    carregado = true;
    conversas = rConv.conversas;
    if (!ativaId && conversas[0]) ativaId = conversas[0].id;
    if (rAut.ok) respostasRapidas = rAut.respostasRapidas || [];
    renderTudo();
  }

  function previaHtml(c) {
    const p = c.previa;
    if (!p || !p.texto) return `<span class="conv-item-text">${t('inbox.sem_mensagens')}</span>`;
    if (p.daEquipe) {
      return `<span class="conv-item-you">${t('inbox.voce')}</span>${V.ticksHtml(p.estadoTick || 'lida', false)}<span class="conv-item-text">${V.esc(p.texto)}</span>`;
    }
    return `<span class="conv-item-text">${V.esc(p.texto)}</span>`;
  }

  function renderLista() {
    const abertas = conversas.filter((c) => c.status === 'aberta').length;
    const aguard = conversas.filter((c) => c.status === 'aguardando').length;
    const resolv = conversas.filter((c) => c.status === 'resolvida').length;
    document.querySelectorAll('[data-badge-inbox]').forEach((b) => {
      b.textContent = String(abertas + aguard);
    });

    const defs = [
      ['todas', t('inbox.todas', { n: conversas.length })],
      ['aberta', t('inbox.abertas', { n: abertas })],
      ['aguardando', t('inbox.aguardando', { n: aguard })],
      ['resolvida', t('inbox.resolvidas', { n: resolv })],
    ];
    const fBox = document.getElementById('inbox-filtros');
    const atual = defs.find(([id]) => id === filtroStatus) || defs[0];
    fBox.innerHTML = `
      <button type="button" class="filtro-combo-btn" id="filtro-combo-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${t('inbox.filtrar')}: ${atual[1]}">${atual[1]}<span class="filtro-seta" aria-hidden="true">▾</span></button>
      <div class="filtro-combo-menu" role="listbox" aria-label="${t('inbox.filtrar')}" hidden>
        ${defs.map(([id, lbl]) => `<button type="button" role="option" aria-selected="${filtroStatus === id}" class="filtro-combo-opcao${filtroStatus === id ? ' active' : ''}" data-filtro="${id}">${lbl}</button>`).join('')}
      </div>`;
    const comboBtn = fBox.querySelector('#filtro-combo-btn');
    const comboMenu = fBox.querySelector('.filtro-combo-menu');
    comboBtn.addEventListener('click', () => {
      const abrir = comboMenu.hidden;
      comboMenu.hidden = !abrir;
      comboBtn.setAttribute('aria-expanded', String(abrir));
    });
    fBox.querySelectorAll('[data-filtro]').forEach((b) =>
      b.addEventListener('click', () => {
        filtroStatus = b.dataset.filtro;
        renderLista();
      }),
    );

    const filtradas = conversas.filter((c) => {
      if (filtroStatus !== 'todas' && c.status !== filtroStatus) return false;
      if (termoBusca) {
        const q = termoBusca.toLowerCase();
        return (
          c.contato.toLowerCase().includes(q) ||
          c.telefone.toLowerCase().includes(q) ||
          (c.previa?.texto || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const listEl = document.getElementById('conv-list');
    if (!conversas.length) {
      V.estado(listEl, {
        tipo: 'vazio',
        texto: t('inbox.vazio'),
        acao: { rotulo: t('nav.conectar'), href: '/conectar' },
      });
      return;
    }
    if (!filtradas.length) {
      V.estado(listEl, {
        tipo: 'vazio',
        texto: t('inbox.vazio_filtro'),
        acao: {
          rotulo: t('inbox.limpar'),
          onClick: () => {
            filtroStatus = 'todas';
            termoBusca = '';
            document.getElementById('inbox-busca').value = '';
            renderLista();
          },
        },
      });
      return;
    }
    listEl.innerHTML = filtradas
      .map(
        (c) => `<button type="button" class="conv-item${c.id === ativaId ? ' active' : ''}" data-conv="${c.id}">
        <div class="conv-item-top">
          <span class="conv-item-name">${V.esc(c.contato)}</span>
          <span class="conv-item-time">${V.esc(c.previa?.hora || '')}</span>
        </div>
        <div class="conv-item-prev">${previaHtml(c)}</div>
        <div class="conv-item-foot">
          ${V.chipStatus(c.status)}
          <span class="muted">${V.esc(c.atendente.split(' ')[0])}</span>
        </div>
      </button>`,
      )
      .join('');
    listEl.querySelectorAll('[data-conv]').forEach((b) =>
      b.addEventListener('click', () => {
        ativaId = b.dataset.conv;
        document.getElementById('inbox-wrap')?.classList.add('mobile-chat-open');
        renderTudo();
      }),
    );
  }

  function renderChat() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    const composer = document.querySelector('.chat-composer');
    composer.hidden = !c;
    if (!c) {
      document.getElementById('chat-head').innerHTML = '';
      V.estado(document.getElementById('chat-messages'), { tipo: 'vazio', texto: t('inbox.sem_selecao') });
      return;
    }
    document.getElementById('btn-abrir-tpl-janela').href = `/conversa/${c.id}?tipo=template`;
    const linkDet = document.getElementById('link-conversa-detalhe');
    if (linkDet) linkDet.href = `/conversa/${c.id}`;

    const head = document.getElementById('chat-head');
    head.innerHTML = `
      <div class="chat-head-contact">
        <div class="chat-head-nome">
          <button type="button" class="btn btn-sm btn-ghost" id="btn-voltar-lista">${t('inbox.voltar')}</button>
          <strong>${V.esc(c.contato)}</strong>
          <span class="mono muted">${V.esc(c.telefone)}</span>
        </div>
        <div class="fio-janela${c.janelaUrgente ? ' urgente' : ''}" data-janela-min="${c.janelaMinutos}">
          <div class="fio-janela-label">
            <span>${c.janelaAberta ? `${t('inbox.janela_aberta')} <strong class="mono" data-janela-tempo>${c.janelaRestante}</strong>` : t('inbox.janela_fechada')}</span>
          </div>
          <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(${V.janelaScale(c.janelaPct)})"></div></div>
        </div>
      </div>
      <div class="page-actions">
        ${V.chipStatus(c.status)}
        <button type="button" class="btn btn-sm" id="btn-detalhes-contato" aria-expanded="false" aria-controls="contato-painel">${t('inbox.detalhes')}</button>
        ${c.status !== 'resolvida' ? `<button type="button" class="btn btn-sm btn-primary" id="btn-resolver-conv">${t('inbox.resolver')}</button>` : `<button type="button" class="btn btn-sm" id="btn-reabrir-conv">${t('inbox.reabrir')}</button>`}
      </div>`;

    document.getElementById('btn-voltar-lista').onclick = () =>
      document.getElementById('inbox-wrap')?.classList.remove('mobile-chat-open');

    document.getElementById('btn-detalhes-contato')?.addEventListener('click', (e) => {
      const painel = document.getElementById('contato-painel');
      const abrir = !painel.classList.contains('aberto');
      V.painel(painel, abrir);
      e.currentTarget.setAttribute('aria-expanded', String(abrir));
    });
    const alterarStatus = async (st) => {
      const r = await V.api(`/api/conversas/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: st }) });
      if (!r.ok) {
        V.toast(r.erro, 'err');
        return;
      }
      const verAguardando = { rotulo: t('inbox.ver_aguardando'), onClick: () => { filtroStatus = 'aguardando'; renderLista(); } };
      if (st === 'resolvida') V.toast(t('inbox.resolvida_toast', { nome: c.contato }), 'ok', verAguardando);
      else V.toast(t('inbox.reaberta_toast'));
      await carregarDados();
    };
    document.getElementById('btn-resolver-conv')?.addEventListener('click', () => alterarStatus('resolvida'));
    document.getElementById('btn-reabrir-conv')?.addEventListener('click', () => alterarStatus('aberta'));

    const msgsEl = document.getElementById('chat-messages');
    msgsEl.innerHTML = c.mensagens
      .map((m) => {
        if (m.de === 'nota') {
          return `<div class="bolha-row sistema"><div class="bolha bolha-nota"><strong>${V.esc(t('inbox.nota_de', { autor: m.autor || t('inbox.equipe') }))}</strong> ${V.esc(m.texto)}<div class="bolha-meta"><span>${V.esc(m.hora)}</span></div></div></div>`;
        }
        const cls = m.de === 'cliente' ? 'cliente' : 'minha';
        const bCls = m.de === 'cliente' ? 'bolha-cliente' : 'bolha-minha';
        return `<div class="bolha-row ${cls}"><div class="bolha ${bCls}">
          ${m.midia ? `<div class="bolha-media"><span class="mono">${V.esc(m.midia)}</span></div>` : ''}
          ${V.esc(m.texto)}
          ${m.botoes ? `<div class="bolha-btns">${m.botoes.map((bt) => `<span class="bolha-btn-item">${V.esc(bt)}</span>`).join('')}</div>` : ''}
          <div class="bolha-meta"><span>${V.esc(m.hora)}</span>${m.de === 'minha' ? V.ticksHtml(m.estado || 'lida', Boolean(m.animando)) : ''}</div>
        </div></div>`;
      })
      .join('');
    msgsEl.scrollTop = msgsEl.scrollHeight;

    const avisoJanela = document.getElementById('inbox-janela-aviso');
    const inp = document.getElementById('inbox-input');
    if (avisoJanela && inp) {
      avisoJanela.hidden = c.janelaAberta;
      inp.disabled = !c.janelaAberta && !modoNota;
    }
  }

  function renderContato() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    if (window.TexloInboxContato) window.TexloInboxContato(c, carregarDados);
  }

  function renderTudo() {
    renderLista();
    renderChat();
    renderContato();
  }

  async function enviarMensagem() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    const inp = document.getElementById('inbox-input');
    const texto = inp.value.trim();
    if (!c || !texto) {
      V.toast(t('inbox.digite'), 'err');
      return;
    }

    const r = await V.api(`/api/conversas/${c.id}/mensagens`, {
      method: 'POST',
      body: JSON.stringify({ tipo: modoNota ? 'nota' : 'texto', texto }),
    });
    if (!r.ok) {
      V.toast(r.erro || t('inbox.falha_envio'), 'err');
      return;
    }
    inp.value = '';
    if (modoNota) {
      modoNota = false;
      document.getElementById('btn-inserir-nota')?.classList.remove('active');
      inp.placeholder = t('inbox.placeholder');
      V.toast(t('inbox.nota_ok'));
      await carregarDados();
      return;
    }
    V.toast(t('inbox.enviada_toast'));
    await carregarDados();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('inbox-busca')?.addEventListener('input', (e) => {
      termoBusca = e.target.value.trim();
      renderLista();
    });

    const inp = document.getElementById('inbox-input');
    const rrPop = document.getElementById('rr-popup');
    inp?.addEventListener('input', () => {
      if (!rrPop) return;
      const val = inp.value;
      if (val.startsWith('/')) {
        const q = val.toLowerCase();
        const matches = respostasRapidas.filter((r) => r.atalho.toLowerCase().includes(q));
        rrPop.innerHTML = matches
          .map(
            (r) =>
              `<button type="button" data-rr-txt="${V.esc(r.texto)}"><span class="mono atalho">${V.esc(r.atalho)}</span><span class="muted">${V.esc(r.titulo)}</span></button>`,
          )
          .join('');
        rrPop.classList.toggle('open', matches.length > 0);
        rrPop.querySelectorAll('[data-rr-txt]').forEach((b) =>
          b.addEventListener('click', () => {
            inp.value = b.dataset.rrTxt;
            rrPop.classList.remove('open');
            inp.focus();
          }),
        );
      } else {
        rrPop.classList.remove('open');
      }
    });

    document.getElementById('btn-inserir-tpl')?.addEventListener('click', () => {
      const c = conversas.find((x) => x.id === ativaId) || conversas[0];
      if (c) location.href = `/conversa/${c.id}?tipo=template`;
    });

    document.getElementById('btn-inserir-nota')?.addEventListener('click', (e) => {
      modoNota = !modoNota;
      e.currentTarget.classList.toggle('active', modoNota);
      inp.disabled = false;
      inp.placeholder = t(modoNota ? 'inbox.placeholder_nota' : 'inbox.placeholder');
    });

    document.getElementById('btn-enviar-msg')?.addEventListener('click', enviarMensagem);
    carregarDados();
  });
})();
