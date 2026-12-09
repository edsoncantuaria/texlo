(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  document.addEventListener('DOMContentLoaded', () => {
    const sucTick = document.getElementById('est-suc-tick');
    if (sucTick) sucTick.innerHTML = V.ticksHtml('lida');

    document.getElementById('btn-toast-demo')?.addEventListener('click', () => {
      V.toast('Confirmação: webhook e número simulado operando normalmente.');
    });
    document.getElementById('btn-limpar-filtro-est')?.addEventListener('click', () => {
      V.toast('Filtros limpos — exibindo todas as 8 conversas.');
    });

    document.getElementById('btn-sim-load')?.addEventListener('click', (e) => {
      const b = e.currentTarget;
      b.classList.add('is-loading');
      b.disabled = true;
      setTimeout(() => {
        b.classList.remove('is-loading');
        b.disabled = false;
        V.toast('Sincronização concluída.');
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
        chip.textContent = 'Reconectado';
        const box = document.getElementById('est-err-box');
        box.style.background = 'var(--visto-claro)';
        box.style.borderColor = '#B7D7EA';
        box.innerHTML =
          '<strong style="color:var(--visto-escuro)">Conexão restabelecida com a WhatsApp Cloud API</strong><p style="font-size:13px;margin-top:4px">Fila drenada sem perda de mensagens.</p>';
        V.toast('Reconexão bem-sucedida após VISTO-NET-503.');
      }, 600);
    });

    document.getElementById('btn-corrigir-tel')?.addEventListener('click', () => {
      document.getElementById('est-tel-inp').value = '+55 (11) 98765-0000';
      document.getElementById('est-campo-tel').classList.remove('invalid');
      V.toast('Número validado no formato E.164.');
    });

    document.getElementById('btn-reenviar-parc')?.addEventListener('click', () => {
      const chip = document.getElementById('est-parc-chip');
      chip.className = 'chip chip-ok';
      chip.textContent = '3 de 3 entregues';
      document.getElementById('est-parc-txt').textContent = 'Todas as 3 mensagens do lote foram entregues.';
      V.toast('Mensagem pendente reenviada com sucesso.');
    });

    let offline = true;
    document.getElementById('btn-toggle-off')?.addEventListener('click', (e) => {
      offline = !offline;
      const chip = document.getElementById('est-off-chip');
      const txt = document.getElementById('est-off-txt');
      if (offline) {
        chip.className = 'chip chip-aguardando';
        chip.textContent = 'Sem internet';
        txt.textContent = 'Você está vendo as conversas em cache. 2 respostas estão na fila e serão enviadas ao reconectar.';
        e.currentTarget.textContent = 'Simular reconexão';
      } else {
        chip.className = 'chip chip-ok';
        chip.textContent = 'Online';
        txt.textContent = 'Conexão restaurada — as 2 respostas da fila foram entregues com duplo check.';
        e.currentTarget.textContent = 'Simular queda';
        V.toast('Conexão restaurada e fila sincronizada.');
      }
    });

    document.getElementById('btn-replay-est')?.addEventListener('click', () => {
      const slot = document.getElementById('est-suc-tick');
      const lbl = document.getElementById('est-suc-lbl');
      slot.innerHTML = V.ticksHtml('enviada', true);
      lbl.textContent = 'Enviada';
      setTimeout(() => {
        lbl.textContent = 'Entregue';
      }, 200);
      setTimeout(() => {
        slot.innerHTML = V.ticksHtml('lida', false);
        lbl.textContent = 'Lida';
      }, 620);
    });
  });
})();
