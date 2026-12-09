(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroSlot = document.getElementById('hero-tick-slot');
  const heroLabel = document.getElementById('hero-tick-label');

  function tocarHero() {
    if (!heroSlot || !heroLabel) return;
    if (reduced) {
      heroSlot.innerHTML = V.ticksHtml('lida', false);
      heroLabel.textContent = 'Lida';
      return;
    }
    heroSlot.innerHTML = V.ticksHtml('enviada', true);
    heroLabel.textContent = 'Enviada';
    setTimeout(() => {
      heroLabel.textContent = 'Entregue';
    }, 200);
    setTimeout(() => {
      heroSlot.innerHTML = V.ticksHtml('lida', false);
      heroLabel.textContent = 'Lida';
    }, 620);
  }

  const stripSlot = document.getElementById('strip-tick-slot');
  const stripLabel = document.getElementById('strip-msg-label');
  const stripSteps = document.querySelectorAll('#visto-timeline .visto-step');

  function setStripStep(step) {
    const order = { enviada: 0, entregue: 1, lida: 2 };
    const idx = order[step] ?? 2;
    stripSteps.forEach((el, i) => el.classList.toggle('active', i <= idx));
  }

  function tocarStrip() {
    if (!stripSlot || !stripLabel) return;
    if (reduced) {
      stripSlot.innerHTML = V.ticksHtml('lida', false);
      stripLabel.textContent = 'Lida';
      setStripStep('lida');
      return;
    }
    stripSlot.innerHTML = V.ticksHtml('enviada', true);
    stripLabel.textContent = 'Enviada';
    setStripStep('enviada');
    setTimeout(() => {
      stripLabel.textContent = 'Entregue';
      setStripStep('entregue');
    }, 200);
    setTimeout(() => {
      stripSlot.innerHTML = V.ticksHtml('lida', false);
      stripLabel.textContent = 'Lida';
      setStripStep('lida');
    }, 620);
  }

  document.addEventListener('DOMContentLoaded', () => {
    tocarHero();
    tocarStrip();
    document.getElementById('btn-replay-tick')?.addEventListener('click', tocarHero);
    document.getElementById('btn-replay-strip')?.addEventListener('click', tocarStrip);
    V.initReveal();
    V.initJanelaDiscreta();
  });
})();
