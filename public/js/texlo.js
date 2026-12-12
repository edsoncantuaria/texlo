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
  V.toast = (msg, tipo = 'ok') => {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle('toast-err', tipo === 'err');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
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
})();
