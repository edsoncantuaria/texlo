(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  let automacoes = [];
  let respostas = [];
  let fora = { ativo: true, inicio: '17:00', fim: '23:30', mensagem: '' };

  async function carregar() {
    const r = await V.api('/api/automacoes');
    if (!r.ok) return;
    automacoes = r.automacoes || [];
    respostas = r.respostasRapidas || [];
    fora = r.foraHorario || fora;
    renderTudo();
  }

  function renderAutomacoes() {
    const principal = automacoes[0];
    if (principal) {
      document.getElementById('fluxo-status-chip').innerHTML = principal.ativa
        ? V.chipStatus('aprovado', 'Ativo')
        : V.chipStatus('rascunho', 'Pausado');
      document.getElementById('btn-toggle-fluxo').textContent = principal.ativa
        ? 'Desativar fluxo'
        : 'Ativar fluxo';
      document.getElementById('flow-canvas').style.opacity = principal.ativa ? '1' : '0.55';
    }
    const extraBox = document.getElementById('aut-extra-list');
    if (extraBox) {
      const extras = automacoes.slice(1);
      extraBox.innerHTML = extras.length
        ? extras
            .map(
              (
                a,
              ) => `<div class="card-soft" style="padding:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <strong>${V.esc(a.nome)}</strong> · <span class="mono" style="font-size:12px;color:var(--realce)">${V.esc(a.gatilho)}</span>
              <div class="muted" style="font-size:13px">${V.esc(a.resposta)}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              ${a.ativa ? V.chipStatus('aprovado', 'Ativa') : V.chipStatus('rascunho', 'Pausada')}
              <button type="button" class="btn btn-sm btn-ghost" data-del-aut="${a.id}">Remover</button>
            </div>
          </div>`,
            )
            .join('')
        : '';
      extraBox.querySelectorAll('[data-del-aut]').forEach((b) =>
        b.addEventListener('click', async () => {
          await V.api(`/api/automacoes/${b.dataset.delAut}`, { method: 'DELETE' });
          V.toast('Automação removida.');
          await carregar();
        }),
      );
    }
  }

  function renderFora() {
    document.getElementById('fora-chip').innerHTML = fora.ativo
      ? V.chipStatus('aprovado', 'Ativo')
      : V.chipStatus('rascunho', 'Inativo');
    document.getElementById('btn-toggle-fora').textContent = fora.ativo
      ? 'Desativar aviso'
      : 'Ativar aviso';
    document.getElementById('hora-ini').value = fora.inicio;
    document.getElementById('hora-fim').value = fora.fim;
    document.getElementById('fora-msg').value = fora.mensagem;
    const resumo = document.getElementById('fora-resumo');
    if (resumo) {
      resumo.textContent = fora.ativo
        ? `Expediente ${fora.inicio} – ${fora.fim}${fora.mensagem ? ` · ${fora.mensagem}` : ''}`
        : 'Aviso desativado: mensagens fora do expediente não recebem resposta automática.';
    }
  }

  function renderRR() {
    document.getElementById('rr-count').textContent = `${respostas.length} atalhos`;
    const box = document.getElementById('rr-list');
    box.innerHTML = respostas
      .map(
        (
          r,
        ) => `<div class="card-soft" style="padding:12px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div><span class="mono" style="color:var(--realce);font-weight:700">${V.esc(r.atalho)}</span><strong style="margin-left:8px">${V.esc(r.titulo)}</strong></div>
          <button type="button" class="btn btn-sm btn-ghost" data-del-rr="${r.id}">Remover</button>
        </div>
        <p class="muted" style="font-size:13px">${V.esc(r.texto)}</p>
      </div>`,
      )
      .join('');
    box.querySelectorAll('[data-del-rr]').forEach((b) =>
      b.addEventListener('click', async () => {
        await V.api(`/api/respostas-rapidas/${b.dataset.delRr}`, { method: 'DELETE' });
        V.toast('Resposta rápida removida.');
        await carregar();
      }),
    );
  }

  function renderTudo() {
    renderAutomacoes();
    renderFora();
    renderRR();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-toggle-fluxo')?.addEventListener('click', async () => {
      const principal = automacoes[0];
      if (!principal) return;
      await V.api(`/api/automacoes/${principal.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ativa: !principal.ativa }),
      });
      V.toast(!principal.ativa ? 'Fluxo de triagem ativado.' : 'Fluxo de triagem pausado.');
      await carregar();
    });

    document
      .getElementById('btn-nova-aut')
      ?.addEventListener('click', () => V.abrirModal('modal-aut'));
    document.getElementById('btn-salvar-aut')?.addEventListener('click', async () => {
      const nome = document.getElementById('aut-nome').value.trim();
      const gatilho = document.getElementById('aut-gatilho').value.trim();
      const resposta = document.getElementById('aut-resposta').value.trim();
      const r = await V.api('/api/automacoes', {
        method: 'POST',
        body: JSON.stringify({ nome, gatilho, resposta, transferirHumano: true }),
      });
      if (!r.ok) {
        V.toast(r.erro || 'Preencha todos os campos.', 'err');
        return;
      }
      V.fecharModal('modal-aut');
      V.toast(`Automação "${nome}" criada.`);
      await carregar();
    });

    document
      .getElementById('btn-editar-fora')
      ?.addEventListener('click', () => V.abrirModal('modal-fora'));

    document.getElementById('btn-toggle-fora')?.addEventListener('click', async () => {
      await V.api('/api/fora-horario', {
        method: 'PUT',
        body: JSON.stringify({ ativo: !fora.ativo }),
      });
      V.fecharModal('modal-fora');
      V.toast(!fora.ativo ? 'Aviso fora de horário ativado.' : 'Aviso fora de horário desativado.');
      await carregar();
    });

    document.getElementById('btn-salvar-fora')?.addEventListener('click', async () => {
      const r = await V.api('/api/fora-horario', {
        method: 'PUT',
        body: JSON.stringify({
          inicio: document.getElementById('hora-ini').value,
          fim: document.getElementById('hora-fim').value,
          mensagem: document.getElementById('fora-msg').value.trim(),
        }),
      });
      if (!r.ok) {
        V.toast(r.erro || 'Horário inválido.', 'err');
        return;
      }
      V.fecharModal('modal-fora');
      V.toast('Horário e mensagem fora de expediente salvos.');
      await carregar();
    });

    document
      .getElementById('btn-nova-rr')
      ?.addEventListener('click', () => V.abrirModal('modal-rr'));
    document.getElementById('btn-salvar-rr')?.addEventListener('click', async () => {
      const r = await V.api('/api/respostas-rapidas', {
        method: 'POST',
        body: JSON.stringify({
          atalho: document.getElementById('rr-atalho').value.trim(),
          titulo: document.getElementById('rr-titulo').value.trim(),
          texto: document.getElementById('rr-texto').value.trim(),
        }),
      });
      if (!r.ok) {
        V.toast(r.erro || 'Preencha atalho, título e texto.', 'err');
        return;
      }
      V.fecharModal('modal-rr');
      document.getElementById('rr-atalho').value = '';
      document.getElementById('rr-titulo').value = '';
      document.getElementById('rr-texto').value = '';
      V.toast(`Resposta rápida ${r.atalho} salva.`);
      await carregar();
    });

    carregar();
  });
})();
