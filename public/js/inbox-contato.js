(function () {
  'use strict';
  const ATENDENTES = ['Mariana Lopes', 'Rafael Souza', 'Júlia Mendes'];

  window.VistoInboxContato = function renderContato(c, onReload) {
    const V = window.Visto;
    const p = document.getElementById('contato-painel');
    if (!V || !c || !p) return;
    p.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <span class="avatar" style="width:40px;height:40px">${V.esc(c.iniciais)}</span>
        <div>
          <div style="font-weight:600">${V.esc(c.contato)}</div>
          <div class="mono muted" style="font-size:12px">${V.esc(c.telefone)}</div>
        </div>
      </div>
      <div class="field">
        <label for="sel-atendente">Atendente atribuído</label>
        <select id="sel-atendente">${ATENDENTES.map((a) => `<option value="${a}"${a === c.atendente ? ' selected' : ''}>${a}</option>`).join('')}</select>
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">Tags</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${c.tags.map((t) => `<span class="tag">${V.esc(t)}</span>`).join('')}</div>
      </div>
      <div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px">Notas internas (${c.notas.length})</div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
          ${c.notas.length ? c.notas.map((n, i) => `<div class="bolha bolha-nota" style="padding:8px 10px;display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><span>${V.esc(n)}</span><button type="button" class="btn btn-ghost btn-sm" style="min-height:24px;padding:0 6px" data-del-nota="${i}" aria-label="Excluir nota">×</button></div>`).join('') : '<div class="muted" style="font-size:13px">Sem notas nesta conversa.</div>'}
        </div>
        <div style="display:flex;gap:6px">
          <input type="text" id="nova-nota-input" placeholder="Adicionar nota...">
          <button type="button" class="btn btn-sm" id="btn-add-nota">Salvar</button>
        </div>
      </div>`;

    document.getElementById('sel-atendente')?.addEventListener('change', async (e) => {
      await V.api(`/api/conversas/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ atendente: e.target.value }),
      });
      V.toast(`Conversa atribuída para ${e.target.value}.`);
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
      V.toast('Nota interna adicionada.');
      await onReload();
    });
    p.querySelectorAll('[data-del-nota]').forEach((b) =>
      b.addEventListener('click', async () => {
        await V.api(`/api/conversas/${c.id}/notas/${b.dataset.delNota}`, { method: 'DELETE' });
        V.toast('Nota removida.');
        await onReload();
      }),
    );
  };
})();
