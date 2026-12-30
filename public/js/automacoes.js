(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let automacoes = [];
  let respostas = [];
  let fora = { ativo: true, inicio: '17:00', fim: '23:30', mensagem: '' };

  async function carregar() {
    const rrBox = document.getElementById('rr-list');
    if (!respostas.length) V.estado(rrBox, { tipo: 'carregando' });
    const r = await V.api('/api/automacoes');
    if (!r.ok) {
      V.erroArea(rrBox, r.erro, carregar);
      return;
    }
    automacoes = r.automacoes || [];
    respostas = r.respostasRapidas || [];
    fora = r.foraHorario || fora;
    renderTudo();
  }

  function renderAutomacoes() {
    const principal = automacoes[0];
    if (principal) {
      document.getElementById('fluxo-status-chip').innerHTML = principal.ativa
        ? V.chipStatus('aprovado', t('chip.ativo'))
        : V.chipStatus('rascunho', t('chip.pausado'));
      document.getElementById('btn-toggle-fluxo').textContent = t(principal.ativa ? 'aut.desativar' : 'aut.ativar');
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
              <strong>${V.esc(a.nome)}</strong> · <span class="mono atalho">${V.esc(a.gatilho)}</span>
              <div class="muted">${V.esc(a.resposta)}</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              ${a.ativa ? V.chipStatus('aprovado', t('chip.ativo')) : V.chipStatus('rascunho', t('chip.pausado'))}
              <button type="button" class="btn btn-sm btn-ghost" data-del-aut="${a.id}">${t('comum.remover')}</button>
            </div>
          </div>`,
            )
            .join('')
        : '';
      extraBox.querySelectorAll('[data-del-aut]').forEach((b) =>
        b.addEventListener('click', async () => {
          const r = await V.api(`/api/automacoes/${b.dataset.delAut}`, { method: 'DELETE' });
          V.toast(r.ok ? t('aut.removida') : r.erro, r.ok ? 'ok' : 'err');
          await carregar();
        }),
      );
    }
  }

  function renderFora() {
    document.getElementById('fora-chip').innerHTML = fora.ativo
      ? V.chipStatus('aprovado', t('chip.ativo'))
      : V.chipStatus('rascunho', t('chip.inativo'));
    document.getElementById('btn-toggle-fora').textContent = t(fora.ativo ? 'aut.desativar_aviso' : 'aut.ativar_aviso');
    document.getElementById('hora-ini').value = fora.inicio;
    document.getElementById('hora-fim').value = fora.fim;
    document.getElementById('fora-msg').value = fora.mensagem;
    const resumo = document.getElementById('fora-resumo');
    if (resumo) {
      resumo.textContent = fora.ativo
        ? `${t('aut.expediente', { ini: fora.inicio, fim: fora.fim })}${fora.mensagem ? ` · ${fora.mensagem}` : ''}`
        : t('aut.fora_off');
    }
  }

  function renderRR() {
    document.getElementById('rr-count').textContent = t('aut.atalhos', { n: respostas.length });
    const box = document.getElementById('rr-list');
    box.innerHTML = respostas
      .map(
        (
          r,
        ) => `<div class="card-soft" style="padding:12px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div><span class="mono atalho">${V.esc(r.atalho)}</span><strong style="margin-left:8px">${V.esc(r.titulo)}</strong></div>
          <button type="button" class="btn btn-sm btn-ghost" data-del-rr="${r.id}">${t('comum.remover')}</button>
        </div>
        <p class="muted">${V.esc(r.texto)}</p>
      </div>`,
      )
      .join('');
    if (!respostas.length) V.estado(box, { tipo: 'vazio', texto: t('aut.sem_atalhos') });
    box.querySelectorAll('[data-del-rr]').forEach((b) =>
      b.addEventListener('click', async () => {
        const r = await V.api(`/api/respostas-rapidas/${b.dataset.delRr}`, { method: 'DELETE' });
        V.toast(r.ok ? t('aut.rr_removida') : r.erro, r.ok ? 'ok' : 'err');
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
      V.toast(t(!principal.ativa ? 'aut.fluxo_on' : 'aut.fluxo_off'));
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
        V.toast(r.erro || t('aut.preencha'), 'err');
        return;
      }
      V.fecharModal('modal-aut');
      V.toast(t('aut.criada', { nome }));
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
      V.toast(t(!fora.ativo ? 'aut.aviso_on' : 'aut.aviso_off'));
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
        V.toast(r.erro || t('aut.hora_invalida'), 'err');
        return;
      }
      V.fecharModal('modal-fora');
      V.toast(t('aut.fora_salvo'));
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
        V.toast(r.erro || t('aut.rr_preencha'), 'err');
        return;
      }
      V.fecharModal('modal-rr');
      document.getElementById('rr-atalho').value = '';
      document.getElementById('rr-titulo').value = '';
      document.getElementById('rr-texto').value = '';
      V.toast(t('aut.rr_salva', { atalho: r.atalho }));
      await carregar();
    });

    carregar();
  });
})();
