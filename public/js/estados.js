(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;
  const t = V.t;

  document.addEventListener('DOMContentLoaded', () => {
    const sucTick = document.getElementById('est-suc-tick');
    if (sucTick) sucTick.innerHTML = V.ticksHtml('lida');

    document.getElementById('btn-toast-demo')?.addEventListener('click', () => {
      V.toast(t('est.toast_demo'));
    });
    document.getElementById('btn-limpar-filtro-est')?.addEventListener('click', () => {
      V.toast(t('est.filtros_limpos'));
    });

    document.getElementById('btn-sim-load')?.addEventListener('click', (e) => {
      const b = e.currentTarget;
      b.classList.add('is-loading');
      b.disabled = true;
      setTimeout(() => {
        b.classList.remove('is-loading');
        b.disabled = false;
        V.toast(t('est.t4_ok'));
      }, 700);
    });

    document.getElementById('btn-retry-503')?.addEventListener('click', (e) => {
      const b = e.currentTarget;
      b.classList.add('is-loading');
      b.disabled = true;
      setTimeout(() => {
        b.classList.remove('is-loading');
        b.disabled = false;
        const chip = document.getElementById('est-err-chip');
        chip.className = 'chip chip-ok';
        chip.textContent = t('est.t5_reconectado');
        const box = document.getElementById('est-err-box');
        box.className = 'alerta';
        box.innerHTML = `<strong>${t('est.t5_ok_titulo')}</strong><p>${t('est.t5_ok_texto')}</p>`;
        V.toast(t('est.t5_toast'));
      }, 600);
    });

    document.getElementById('btn-corrigir-tel')?.addEventListener('click', () => {
      document.getElementById('est-tel-inp').value = '+55 (11) 98765-0000';
      document.getElementById('est-campo-tel').classList.remove('invalid');
      V.toast(t('est.t6_ok'));
    });

    document.getElementById('btn-reenviar-parc')?.addEventListener('click', () => {
      const chip = document.getElementById('est-parc-chip');
      chip.className = 'chip chip-ok';
      chip.textContent = t('est.t7_tag_ok');
      document.getElementById('est-parc-txt').textContent = t('est.t7_texto_ok');
      V.toast(t('est.t7_toast'));
    });

    let offline = true;
    document.getElementById('btn-toggle-off')?.addEventListener('click', (e) => {
      offline = !offline;
      const chip = document.getElementById('est-off-chip');
      const txt = document.getElementById('est-off-txt');
      if (offline) {
        chip.className = 'chip chip-aguardando';
        chip.textContent = t('est.t8_off');
        txt.textContent = t('est.t8_off_texto');
        e.currentTarget.textContent = t('est.t8_reconectar');
      } else {
        chip.className = 'chip chip-ok';
        chip.textContent = t('est.t8_on');
        txt.textContent = t('est.t8_on_texto');
        e.currentTarget.textContent = t('est.t8_cair');
        V.toast(t('est.t8_toast'));
      }
    });

    document.getElementById('btn-replay-est')?.addEventListener('click', () => {
      const slot = document.getElementById('est-suc-tick');
      slot.innerHTML = V.ticksHtml('enviada', true);
      setTimeout(() => {
        slot.innerHTML = V.ticksHtml('entregue', true);
      }, 300);
      setTimeout(() => {
        slot.innerHTML = V.ticksHtml('lida', true);
      }, 700);
    });
  });
})();
