(function () {
  'use strict';
  const V = (window.Texlo = {});

  V.icons = {
    clock:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
    check2:
      '<svg viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6.5 4.8 9.8 11.2 2.2"/><path d="M7.2 8.2 9.2 9.8 15.8 2.2"/></svg>',
    attach:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
    template:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h3"/></svg>',
    note:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
    cross:
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    send:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>',
  };

  V.esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  V.fmtNum = (n) => Number(n || 0).toLocaleString('pt-BR');
  V.fmtPct = (num, den) => (!den ? '0,0%' : `${((num / den) * 100).toFixed(1).replace('.', ',')}%`);

  const ROTULOS_TICK = { enviada: 'Enviada', entregue: 'Entregue', lida: 'Lida' };
  const TRACO_TICK = '<path class="t1" d="M1.5 6.5 4.8 9.8 11.2 2.2"/><path class="t2" d="M7.2 8.2 9.2 9.8 15.8 2.2"/>';
  const TRACO_FALHA = '<path class="t1" d="M5 2.5 13 9.5M13 2.5 5 9.5"/>';

  /* Estado sempre com ícone + rótulo; falha vira carimbo. */
  V.ticksHtml = (estado = 'lida', animando = false) => {
    const falha = estado === 'falha' || estado === 'erro';
    const rotulo = falha ? 'Falha' : ROTULOS_TICK[estado] || ROTULOS_TICK.lida;
    return `<span class="ticks${animando ? ' animando' : ''}${falha ? ' carimba' : ''}" data-estado="${V.esc(estado)}"><svg viewBox="0 0 18 12" aria-hidden="true">${falha ? TRACO_FALHA : TRACO_TICK}</svg><span class="ticks-rotulo">${rotulo}</span></span>`;
  };

  V.chipStatus = (status, customText) => {
    const map = {
      aberta: { cls: 'chip-aberta', txt: 'Aberta', ic: '' },
      aguardando: { cls: 'chip-aguardando', txt: 'Aguardando', ic: V.icons.clock },
      resolvida: { cls: 'chip-resolvida', txt: 'Resolvida', ic: V.icons.check2 },
      aprovado: { cls: 'chip-aprovado', txt: 'Aprovado', ic: V.icons.check2 },
      pendente: { cls: 'chip-pendente', txt: 'Pendente', ic: V.icons.clock },
      rejeitado: { cls: 'chip-rejeitado', txt: 'Rejeitado', ic: V.icons.cross },
      concluida: { cls: 'chip-concluida', txt: 'Concluída', ic: V.icons.check2 },
      agendada: { cls: 'chip-agendada', txt: 'Agendada', ic: V.icons.clock },
      enviando: { cls: 'chip-aberta', txt: 'Enviando', ic: V.icons.send },
      rascunho: { cls: 'chip-rascunho', txt: 'Rascunho', ic: V.icons.note },
      cancelada: { cls: 'chip-cancelada', txt: 'Cancelada', ic: V.icons.cross },
    };
    const item = map[status] || { cls: 'chip-neutro', txt: status, ic: '' };
    return `<span class="chip ${item.cls}">${item.ic}<span>${V.esc(customText || item.txt)}</span></span>`;
  };

  V.fmtTemplate = (texto) =>
    V.esc(texto).replace(/\{\{(\d+)\}\}/g, '<span class="tpl-var">{{$1}}</span>');

  V.janelaScale = (pct) => Math.max(0, Math.min(1, Number(pct) / 100)).toFixed(3);
  V.fmtJanelaMin = (mins) => {
    const c = Math.max(0, Math.round(mins));
    return `${String(Math.floor(c / 60)).padStart(2, '0')}h${String(c % 60).padStart(2, '0')}`;
  };

  let toastTimer = null;
  V.toast = (msg, tipo = 'ok', acao) => {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    if (acao && acao.rotulo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-acao';
      b.textContent = acao.rotulo;
      b.addEventListener('click', () => {
        el.classList.remove('show');
        if (acao.href) location.href = acao.href;
        else if (acao.onClick) acao.onClick();
      });
      el.appendChild(b);
    }
    el.classList.toggle('toast-err', tipo === 'err');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), acao ? 6000 : 2800);
  };

  V.api = async (url, opts = {}) => {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts,
    });
    const data = await res.json().catch(() => ({ ok: false, erro: 'Resposta inválida.' }));
    return { status: res.status, ...data };
  };

  let lastFocus = null;
  V.abrirModal = (id) => {
    const scrim = document.getElementById(id);
    if (!scrim) return;
    lastFocus = document.activeElement;
    scrim.classList.add('open');
    const first = scrim.querySelector('button, [href], input, select, textarea');
    if (first) first.focus();
  };
  V.fecharModal = (id) => {
    const scrim = typeof id === 'string' ? document.getElementById(id) : id;
    if (!scrim) return;
    scrim.classList.remove('open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  };

  V.checkTableOverflow = () => {
    document.querySelectorAll('.table-wrap').forEach((wrap) => {
      const ov = wrap.scrollWidth > wrap.clientWidth + 1;
      const end = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 2;
      wrap.classList.toggle('has-overflow', ov && !end);
      if (!wrap.dataset.overflowBound) {
        wrap.dataset.overflowBound = '1';
        wrap.addEventListener(
          'scroll',
          () => {
            const has = wrap.scrollWidth > wrap.clientWidth + 1;
            const atEnd = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 2;
            wrap.classList.toggle('has-overflow', has && !atEnd);
          },
          { passive: true },
        );
      }
    });
  };

  let janelaTimer = null;
  V.initJanelaDiscreta = () => {
    if (janelaTimer) return;
    janelaTimer = setInterval(() => {
      document.querySelectorAll('.fio-janela[data-janela-min]').forEach((el) => {
        const atual = parseInt(el.dataset.janelaMin || '0', 10);
        if (isNaN(atual) || atual <= 0) return;
        const prox = atual - 1;
        el.dataset.janelaMin = String(prox);
        const pct = Math.max(0, Math.min(100, (prox / 1440) * 100));
        const fill = el.querySelector('.fio-janela-fill');
        if (fill) fill.style.transform = `scaleX(${V.janelaScale(pct)})`;
        const tempoEl = el.querySelector('[data-janela-tempo]');
        if (tempoEl) tempoEl.textContent = V.fmtJanelaMin(prox);
        el.classList.toggle('urgente', prox <= 270);
      });
    }, 60000);
  };

  V.initReveal = () => {
    const els = document.querySelectorAll('[data-rev]');
    if (!els.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.target.classList.toggle('in', en.isIntersecting)),
      { threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
  };

  function fecharPopovers() {
    document.querySelectorAll('.info-pop.open').forEach((p) => p.classList.remove('open'));
    document
      .querySelectorAll('.info-btn[aria-expanded="true"]')
      .forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }

  document.addEventListener('click', (e) => {
    const infoBtn = e.target.closest('.info-btn');
    if (infoBtn) {
      e.stopPropagation();
      const pop = infoBtn.closest('.info-wrap')?.querySelector('.info-pop');
      const wasOpen = pop?.classList.contains('open');
      fecharPopovers();
      if (pop && !wasOpen) {
        pop.classList.add('open');
        infoBtn.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    if (e.target.closest('.info-pop-close') || !e.target.closest('.info-pop')) fecharPopovers();
    const closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
      V.fecharModal(closeBtn.closest('.modal-scrim'));
      return;
    }
    if (e.target.classList.contains('modal-scrim')) V.fecharModal(e.target);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      fecharPopovers();
      document.querySelectorAll('.modal-scrim.open').forEach((m) => V.fecharModal(m));
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', async () => {
        await V.api('/api/auth/logout', { method: 'POST' });
        location.href = '/entrar';
      });
    }
    requestAnimationFrame(() => {
      V.checkTableOverflow();
      V.initJanelaDiscreta();
    });
  });

  window.addEventListener('resize', () => V.checkTableOverflow(), { passive: true });

  /* Controles proprios: seletor, calendario, numero com passo e foto.
     O campo nativo fica oculto como fonte do valor (formulario e eventos
     continuam iguais); nada da UI do sistema aparece. */
  const rotuloDe = (el) => el.getAttribute('aria-label') || (el.id && document.querySelector(`label[for="${el.id}"]`) ? document.querySelector(`label[for="${el.id}"]`).textContent.trim() : '') || (el.closest('label') ? el.closest('label').childNodes[0].textContent.trim() : '') || el.name || '';
  const disparar = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  let caixaAberta = null;
  const fecharCaixa = () => { if (caixaAberta) { caixaAberta.caixa.remove(); caixaAberta.botao.setAttribute('aria-expanded', 'false'); caixaAberta = null; } };
  function abrirCaixa(botao, caixa) {
    fecharCaixa();
    document.body.append(caixa);
    const r = botao.getBoundingClientRect();
    caixa.style.minWidth = `${r.width}px`;
    caixa.style.left = `${Math.max(8, Math.min(r.left, innerWidth - caixa.offsetWidth - 8))}px`;
    caixa.style.top = `${r.bottom + caixa.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - caixa.offsetHeight - 4) : r.bottom + 4}px`;
    botao.setAttribute('aria-expanded', 'true');
    caixaAberta = { botao, caixa };
  }
  document.addEventListener('click', (ev) => { if (caixaAberta && !ev.target.closest('.seletor-caixa,.calendario-caixa') && ev.target !== caixaAberta.botao && !caixaAberta.botao.contains(ev.target)) fecharCaixa(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && caixaAberta) { fecharCaixa(); } });

  function melhorarSeletor(sel) {
    sel.dataset.controle = '1';
    const rotulo = rotuloDe(sel);
    const wrap = document.createElement('span');
    wrap.className = 'seletor';
    sel.before(wrap);
    wrap.append(sel);
    sel.classList.add('controle-oculto');
    sel.tabIndex = -1;
    sel.removeAttribute('required');
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'seletor-botao';
    botao.setAttribute('aria-haspopup', 'listbox');
    botao.setAttribute('aria-expanded', 'false');
    if (rotulo) botao.setAttribute('aria-label', rotulo);
    botao.innerHTML = '<span class="seletor-valor"></span><span class="seletor-seta" aria-hidden="true"></span>';
    wrap.append(botao);
    const sincronizar = () => { const o = sel.options[sel.selectedIndex]; botao.querySelector('.seletor-valor').textContent = o ? o.textContent : ''; };
    sel._sincronizar = sincronizar;
    sincronizar();
    sel.addEventListener('change', sincronizar);
    let ativo = 0;
    const escolher = (i) => { if (sel.options[i]) { sel.selectedIndex = i; sincronizar(); disparar(sel); } fecharCaixa(); botao.focus(); };
    const abrir = () => {
      ativo = Math.max(0, sel.selectedIndex);
      const caixa = document.createElement('div');
      caixa.className = 'seletor-caixa';
      caixa.setAttribute('role', 'listbox');
      if (rotulo) caixa.setAttribute('aria-label', rotulo);
      caixa.innerHTML = [...sel.options].map((o, i) => `<button type="button" role="option" data-i="${i}" aria-selected="${i === sel.selectedIndex}" class="seletor-opcao${i === ativo ? ' ativa' : ''}"><span>${V.esc(o.textContent)}</span>${i === sel.selectedIndex ? '<span aria-hidden="true">✓</span>' : ''}</button>`).join('');
      caixa.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) escolher(Number(b.dataset.i)); });
      caixa.addEventListener('mousemove', (ev) => { const b = ev.target.closest('[data-i]'); if (b) { ativo = Number(b.dataset.i); caixa.querySelectorAll('.seletor-opcao').forEach((x, j) => x.classList.toggle('ativa', j === ativo)); } });
      abrirCaixa(botao, caixa);
      caixa.querySelector('.ativa')?.scrollIntoView({ block: 'nearest' });
    };
    botao.addEventListener('click', (ev) => { ev.preventDefault(); sincronizar(); if (caixaAberta && caixaAberta.botao === botao) fecharCaixa(); else abrir(); });
    botao.addEventListener('keydown', (ev) => {
      const aberta = caixaAberta && caixaAberta.botao === botao;
      if (!aberta && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(ev.key)) { ev.preventDefault(); abrir(); return; }
      if (!aberta) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        ativo = Math.min(sel.options.length - 1, Math.max(0, ativo + (ev.key === 'ArrowDown' ? 1 : -1)));
        caixaAberta.caixa.querySelectorAll('.seletor-opcao').forEach((x, j) => x.classList.toggle('ativa', j === ativo));
        caixaAberta.caixa.querySelector('.ativa')?.scrollIntoView({ block: 'nearest' });
      }
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); escolher(ativo); }
      if (ev.key === 'Home') { ev.preventDefault(); ativo = 0; }
      if (ev.key === 'End') { ev.preventDefault(); ativo = sel.options.length - 1; }
    });
  }

  function melhorarData(inp) {
    inp.dataset.controle = '1';
    const rotulo = rotuloDe(inp);
    const wrap = document.createElement('span');
    wrap.className = 'seletor';
    inp.before(wrap);
    wrap.append(inp);
    inp.classList.add('controle-oculto');
    inp.tabIndex = -1;
    inp.removeAttribute('required');
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'seletor-botao';
    botao.setAttribute('aria-haspopup', 'dialog');
    botao.setAttribute('aria-expanded', 'false');
    if (rotulo) botao.setAttribute('aria-label', rotulo);
    botao.innerHTML = '<span class="seletor-valor"></span><span class="seletor-seta" aria-hidden="true"></span>';
    wrap.append(botao);
    const fmt = () => {
      if (!inp.value) return '—';
      const [a, m, d] = inp.value.split('-').map(Number);
      return new Intl.DateTimeFormat(document.documentElement.lang || 'pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, d)));
    };
    const sincronizar = () => { botao.querySelector('.seletor-valor').textContent = fmt(); };
    inp._sincronizar = sincronizar;
    sincronizar();
    inp.addEventListener('change', sincronizar);
    botao.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (caixaAberta && caixaAberta.botao === botao) { fecharCaixa(); return; }
      const base = inp.value ? inp.value.split('-').map(Number) : (() => { const h = new Date(); return [h.getFullYear(), h.getMonth() + 1, h.getDate()]; })();
      let ano = base[0]; let mes = base[1] - 1;
      const caixa = document.createElement('div');
      caixa.className = 'calendario-caixa';
      caixa.setAttribute('role', 'dialog');
      if (rotulo) caixa.setAttribute('aria-label', rotulo);
      const pintar = () => {
        const primeiro = new Date(Date.UTC(ano, mes, 1));
        const dias = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
        const inicio = (primeiro.getUTCDay() + 6) % 7;
        const nomeMes = new Intl.DateTimeFormat(document.documentElement.lang || 'pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(primeiro);
        let celulas = '';
        for (let i = 0; i < inicio; i++) celulas += '<span></span>';
        for (let d = 1; d <= dias; d++) {
          const iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const fora = (inp.min && iso < inp.min) || (inp.max && iso > inp.max);
          celulas += `<button type="button" data-dia="${iso}" ${fora ? 'disabled' : ''} class="${iso === inp.value ? 'escolhido' : ''}" aria-pressed="${iso === inp.value}">${d}</button>`;
        }
        caixa.innerHTML = `<div class="cal-cab"><button type="button" data-nav="-1" aria-label="Mês anterior">‹</button><strong>${V.esc(nomeMes)}</strong><button type="button" data-nav="1" aria-label="Próximo mês">›</button></div><div class="cal-grade">${celulas}</div>`;
      };
      pintar();
      caixa.addEventListener('click', (ev) => {
        const nav = ev.target.closest('[data-nav]');
        if (nav) { mes += Number(nav.dataset.nav); if (mes < 0) { mes = 11; ano--; } if (mes > 11) { mes = 0; ano++; } pintar(); return; }
        const dia = ev.target.closest('[data-dia]');
        if (dia) { inp.value = dia.dataset.dia; sincronizar(); disparar(inp); fecharCaixa(); botao.focus(); }
      });
      abrirCaixa(botao, caixa);
    });
  }


  function melhorarHora(inp) {
    inp.dataset.controle = '1';
    const rotulo = rotuloDe(inp);
    const wrap = document.createElement('span');
    wrap.className = 'seletor';
    inp.before(wrap);
    wrap.append(inp);
    inp.classList.add('controle-oculto');
    inp.tabIndex = -1;
    inp.removeAttribute('required');
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'seletor-botao';
    botao.setAttribute('aria-haspopup', 'listbox');
    botao.setAttribute('aria-expanded', 'false');
    if (rotulo) botao.setAttribute('aria-label', rotulo);
    botao.innerHTML = '<span class="seletor-valor"></span><span class="seletor-seta" aria-hidden="true"></span>';
    wrap.append(botao);
    const sincronizar = () => { botao.querySelector('.seletor-valor').textContent = inp.value || '--:--'; };
    inp._sincronizar = sincronizar;
    sincronizar();
    inp.addEventListener('change', sincronizar);
    botao.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (caixaAberta && caixaAberta.botao === botao) { fecharCaixa(); return; }
      const caixa = document.createElement('div');
      caixa.className = 'seletor-caixa';
      caixa.setAttribute('role', 'listbox');
      if (rotulo) caixa.setAttribute('aria-label', rotulo);
      const horas = [];
      for (let h = 0; h < 24; h++) for (const m of [0, 30]) horas.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      caixa.innerHTML = horas.map((h) => `<button type="button" role="option" data-hora="${h}" aria-selected="${h === inp.value}" class="seletor-opcao${h === inp.value ? ' ativa' : ''}"><span>${h}</span>${h === inp.value ? '<span aria-hidden="true">✓</span>' : ''}</button>`).join('');
      caixa.addEventListener('click', (e2) => {
        const b = e2.target.closest('[data-hora]');
        if (b) { inp.value = b.dataset.hora; sincronizar(); disparar(inp); fecharCaixa(); botao.focus(); }
      });
      abrirCaixa(botao, caixa);
      caixa.querySelector('.ativa')?.scrollIntoView({ block: 'center' });
    });
  }

  function melhorarNumero(inp) {
    inp.dataset.controle = '1';
    const passo = Number(inp.step) || 1;
    const min = inp.min === '' ? -Infinity : Number(inp.min);
    const max = inp.max === '' ? Infinity : Number(inp.max);
    if (!inp.getAttribute('aria-label') && rotuloDe(inp)) inp.setAttribute('aria-label', rotuloDe(inp));
    inp.type = 'text';
    inp.inputMode = 'numeric';
    const wrap = document.createElement('span');
    wrap.className = 'numero';
    inp.before(wrap);
    const menos = document.createElement('button');
    menos.type = 'button'; menos.textContent = '−'; menos.setAttribute('aria-label', 'Diminuir');
    const mais = document.createElement('button');
    mais.type = 'button'; mais.textContent = '+'; mais.setAttribute('aria-label', 'Aumentar');
    wrap.append(menos, inp, mais);
    const ajustar = (delta) => {
      const atual = Number(String(inp.value).replace(',', '.')) || 0;
      inp.value = String(Math.min(max, Math.max(min, atual + delta)));
      disparar(inp);
    };
    menos.addEventListener('click', () => ajustar(-passo));
    mais.addEventListener('click', () => ajustar(passo));
  }

  function melhorarFoto(caixaFoto) {
    caixaFoto.dataset.controle = '1';
    const arquivo = caixaFoto.querySelector('input[type="file"]');
    const oculto = caixaFoto.querySelector('input[type="hidden"]');
    const previa = caixaFoto.querySelector('[data-foto-previa]');
    const botao = caixaFoto.querySelector('[data-foto-botao]');
    const remover = caixaFoto.querySelector('[data-foto-remover]');
    const ajuda = caixaFoto.querySelector('[data-foto-ajuda]');
    if (!arquivo || !oculto || !botao) return;
    const pintar = () => {
      if (previa) previa.innerHTML = oculto.value ? `<img src="${oculto.value}" alt="">` : '<span aria-hidden="true">◐</span>';
      if (remover) remover.hidden = !oculto.value;
      botao.textContent = oculto.value ? botao.dataset.trocar || botao.textContent : botao.dataset.adicionar || botao.textContent;
    };
    pintar();
    oculto.addEventListener('change', pintar);
    botao.addEventListener('click', () => arquivo.click());
    if (remover) remover.addEventListener('click', () => { oculto.value = ''; pintar(); disparar(oculto); });
    arquivo.addEventListener('change', () => {
      const f = arquivo.files && arquivo.files[0];
      arquivo.value = '';
      if (!f) return;
      if (f.size > 240 * 1024) { if (ajuda) ajuda.textContent = ajuda.dataset.erro || '240 KB'; return; }
      const leitor = new FileReader();
      leitor.onload = () => { oculto.value = String(leitor.result); pintar(); disparar(oculto); };
      leitor.readAsDataURL(f);
    });
  }


  function melhorarSugestoes(inp) {
    const lista = document.getElementById(inp.getAttribute('list'));
    inp.removeAttribute('list');
    inp.dataset.controle = '1';
    inp.setAttribute('autocomplete', 'off');
    if (!lista) return;
    lista.hidden = true;
    const abrir = () => {
      const termo = inp.value.trim().toLowerCase();
      const opcoes = [...lista.options].map((o) => o.value).filter((v) => !termo || v.toLowerCase().includes(termo));
      if (!opcoes.length) { fecharCaixa(); return; }
      const caixa = document.createElement('div');
      caixa.className = 'seletor-caixa';
      caixa.setAttribute('role', 'listbox');
      caixa.innerHTML = opcoes.map((v) => `<button type="button" role="option" aria-selected="false" class="seletor-opcao" data-valor="${V.esc(v)}"><span>${V.esc(v)}</span></button>`).join('');
      caixa.addEventListener('mousedown', (ev) => {
        const b = ev.target.closest('[data-valor]');
        if (b) { ev.preventDefault(); inp.value = b.dataset.valor; disparar(inp); fecharCaixa(); inp.focus(); }
      });
      abrirCaixa(inp, caixa);
    };
    inp.addEventListener('focus', abrir);
    inp.addEventListener('input', abrir);
    inp.addEventListener('blur', () => setTimeout(() => { if (caixaAberta && caixaAberta.botao === inp) fecharCaixa(); }, 120));
  }

  function melhorarDetalhes(det) {
    det.dataset.controle = '1';
    const resumo = det.querySelector('summary');
    if (!resumo) return;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'pergunta-botao';
    const titulo = resumo.cloneNode(true);
    titulo.querySelectorAll('*').forEach((el) => { if (/^[+\u2212-]$/.test(el.textContent.trim())) el.remove(); });
    botao.innerHTML = `<span>${titulo.innerHTML.trim().replace(/\s*[+\u2212-]$/, '')}</span><span class="pergunta-sinal" aria-hidden="true">${det.open ? '−' : '+'}</span>`;
    const corpo = [...det.children].filter((c) => c !== resumo);
    const caixa = document.createElement('div');
    caixa.className = det.className;
    caixa.append(botao, ...corpo);
    const pintar = () => {
      const aberta = botao.getAttribute('aria-expanded') === 'true';
      corpo.forEach((c) => { c.hidden = !aberta; });
      botao.querySelector('.pergunta-sinal').textContent = aberta ? '−' : '+';
    };
    botao.setAttribute('aria-expanded', det.open ? 'true' : 'false');
    botao.addEventListener('click', () => { botao.setAttribute('aria-expanded', botao.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); pintar(); });
    det.replaceWith(caixa);
    pintar();
  }

  function melhorarControles(raiz) {
    (raiz || document).querySelectorAll('select:not([data-controle])').forEach(melhorarSeletor);
    (raiz || document).querySelectorAll('input[type="date"]:not([data-controle])').forEach(melhorarData);
    (raiz || document).querySelectorAll('input[type="time"]:not([data-controle])').forEach(melhorarHora);
    (raiz || document).querySelectorAll('input[type="number"]:not([data-controle])').forEach(melhorarNumero);
    (raiz || document).querySelectorAll('[data-foto]:not([data-controle])').forEach(melhorarFoto);
    (raiz || document).querySelectorAll('input[list]:not([data-controle])').forEach(melhorarSugestoes);
    (raiz || document).querySelectorAll('details:not([data-controle])').forEach(melhorarDetalhes);
    (raiz || document).querySelectorAll('[title]').forEach((el) => {
      if (!el.getAttribute('aria-label') && !el.textContent.trim()) el.setAttribute('aria-label', el.getAttribute('title'));
      el.removeAttribute('title');
    });
  }
  V.melhorarControles = melhorarControles;
  const observador = new MutationObserver(() => melhorarControles(document));
  observador.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => melhorarControles(document));
  setInterval(() => document.querySelectorAll('select[data-controle],input[type="date"][data-controle],input[type="time"][data-controle]').forEach((el) => el._sincronizar && el._sincronizar()), 700);

})();
