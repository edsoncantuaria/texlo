(function () {
  'use strict';
  const atendentesDe = (atual) => [...new Set([document.body.dataset.usuario, atual].filter(Boolean))];

  window.TexloInboxContato = function renderContato(c, onReload) {
    const V = window.Texlo;
    const p = document.getElementById('contato-painel');
    if (!V || !c || !p) return;
    const t = V.t;
    p.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <span class="avatar" style="width:40px;height:40px">${c.fotoUrl ? `<img src="${V.esc(c.fotoUrl)}" alt="">` : V.esc(c.iniciais)}</span>
        <div>
          <div style="font-weight:600">${V.esc(c.contato)}</div>
          <div class="mono muted" style="font-size:12px">${V.esc(c.telefone)}</div>
        </div>
      </div>
      <div class="field">
        <span class="rotulo">${t('contato.foto')}</span>
        <span class="foto-campo" data-foto>
          <span class="foto-previa" data-foto-previa></span>
          <span class="foto-acoes">
            <button type="button" class="btn btn-sm" data-foto-botao data-adicionar="${t('contato.foto_add')}" data-trocar="${t('contato.foto_trocar')}">${t('contato.foto_add')}</button>
            <button type="button" class="btn btn-sm" data-foto-remover hidden>${t('comum.remover')}</button>
            <span class="muted" style="font-size:12px" data-foto-ajuda data-erro="${t('contato.foto_grande')}">${t('contato.foto_ajuda')}</span>
          </span>
          <input type="file" accept="image/png,image/jpeg,image/webp" class="controle-oculto" tabindex="-1" aria-label="${t('contato.foto_rotulo')}">
          <input type="hidden" id="foto-contato" value="${V.esc(c.fotoUrl || '')}">
        </span>
      </div>
      <div class="field">
        <label for="sel-atendente">${t('contato.atendente')}</label>
        <select id="sel-atendente">${atendentesDe(c.atendente).map((a) => `<option value="${V.esc(a)}"${a === c.atendente ? ' selected' : ''}>${V.esc(a)}</option>`).join('')}</select>
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">${t('contato.optin')}</div>
        <div style="display:flex;gap:8px;align-items:center;justify-content:space-between">
          <span class="muted" style="font-size:13px">${t(c.optIn ? 'contato.autorizado' : 'contato.sem_autorizacao')}</span>
          <button type="button" class="btn btn-sm" id="btn-opt-in">${t(c.optIn ? 'comum.remover' : 'contato.registrar')}</button>
        </div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">${t('contato.tags')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${c.tags.map((t) => `<span class="tag">${V.esc(t)}</span>`).join('')}</div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">${t('contato.notas', { n: c.notas.length })}</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
          ${c.notas.length ? c.notas.map((n, i) => `<div class="bolha bolha-nota" style="padding:8px 10px;display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span>${V.esc(n)}</span><button type="button" class="btn btn-ghost btn-sm" style="min-height:24px;padding:0 6px" data-del-nota="${i}" aria-label="${t('contato.excluir_nota')}">${V.icon('x')}</button></div>`).join('') : `<div class="muted">${t('contato.sem_notas')}</div>`}
        </div>
        <div style="display:flex;gap:6px">
          <input type="text" id="nova-nota-input" placeholder="${t('contato.nova_nota')}" aria-label="${t('contato.nova_nota')}">
          <button type="button" class="btn btn-sm" id="btn-add-nota">${t('comum.salvar')}</button>
        </div>
      </div>`;

    document.getElementById('foto-contato')?.addEventListener('change', async (e) => {
      const r = await V.api(`/api/contatos/${c.contatoId}/foto`, {
        method: 'PATCH',
        body: JSON.stringify({ fotoUrl: e.target.value }),
      });
      if (!r.ok) { V.toast(r.erro || t('contato.foto_erro'), 'err'); return; }
      V.toast(t(e.target.value ? 'contato.foto_salva' : 'contato.foto_removida'));
      await onReload();
    });
    document.getElementById('sel-atendente')?.addEventListener('change', async (e) => {
      await V.api(`/api/conversas/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ atendente: e.target.value }),
      });
      V.toast(t('contato.atribuida', { nome: e.target.value }));
      await onReload();
    });
    document.getElementById('btn-opt-in')?.addEventListener('click', async () => {
      const r = await V.api(`/api/contatos/${c.contatoId}/opt-in`, {
        method: 'PATCH',
        body: JSON.stringify({ optIn: !c.optIn }),
      });
      if (!r.ok) {
        V.toast(r.erro || t('contato.optin_erro'), 'err');
        return;
      }
      V.toast(t(r.optIn ? 'contato.optin_ok' : 'contato.optin_fora'));
      await onReload();
    });
    document.getElementById('btn-add-nota')?.addEventListener('click', async () => {
      const inp = document.getElementById('nova-nota-input');
      const texto = inp.value.trim();
      if (!texto) return;
      await V.api(`/api/conversas/${c.id}/notas`, {
        method: 'POST',
        body: JSON.stringify({ texto }),
      });
      V.toast(t('contato.nota_add'));
      await onReload();
    });
    p.querySelectorAll('[data-del-nota]').forEach((b) =>
      b.addEventListener('click', async () => {
        await V.api(`/api/conversas/${c.id}/notas/${b.dataset.delNota}`, { method: 'DELETE' });
        V.toast(t('contato.nota_removida'));
        await onReload();
      }),
    );
  };
})();
