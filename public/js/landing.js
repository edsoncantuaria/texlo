(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slot = document.getElementById('hero-tick-slot');
  const passos = document.querySelectorAll('#ciclo-estados [data-step]');
  const ORDEM = ['enviada', 'entregue', 'lida'];
  let agendados = [];

  function marcar(estado) {
    slot.innerHTML = V.ticksHtml(estado, !reduced);
    passos.forEach((el) =>
      el.classList.toggle('atual', ORDEM.indexOf(el.dataset.step) <= ORDEM.indexOf(estado)),
    );
  }

  function tocarCiclo() {
    if (!slot) return;
    agendados.forEach(clearTimeout);
    if (reduced) {
      marcar('lida');
      return;
    }
    marcar('enviada');
    agendados = [
      setTimeout(() => marcar('entregue'), 180),
      setTimeout(() => marcar('lida'), 400),
    ];
  }

  document.addEventListener('DOMContentLoaded', () => {
    tocarCiclo();
    document.getElementById('btn-replay-tick')?.addEventListener('click', tocarCiclo);
    V.initReveal();
  });
})();
