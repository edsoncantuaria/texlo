(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  let templates = [];
  let filtro = 'todos';

  async function carregar() {
    const r = await V.api('/api/templates');
    if (r.ok) templates = r.templates || [];
    render();
  }

  function renderFiltros() {
    const counts = {
      todos: templates.length,
      aprovado: templates.filter((t) => t.status === 'aprovado').length,
      pendente: templates.filter((t) => t.status === 'pendente').length,
      rejeitado: templates.filter((t) => t.status === 'rejeitado').length,
    };
    const defs = [
      ['todos', `Todos (${counts.todos})`],
      ['aprovado', `Aprovados (${counts.aprovado})`],
      ['pendente', `Pendentes (${counts.pendente})`],
      ['rejeitado', `Rejeitados (${counts.rejeitado})`],
    ];
    const box = document.getElementById('tpl-filtros');
    box.innerHTML = defs
      .map(
        ([id, lbl]) =>
          `<button type="button" class="filter-pill${filtro === id ? ' active' : ''}" data-tf="${id}">${lbl}</button>`,
      )
      .join('');
    box.querySelectorAll('[data-tf]').forEach((b) =>
      b.addEventListener('click', () => {
        filtro = b.dataset.tf;
        render();
      }),
    );
  }

  function render() {
    renderFiltros();
    const lista = filtro === 'todos' ? templates : templates.filter((t) => t.status === filtro);
    const grid = document.getElementById('tpl-grid');
    grid.innerHTML = lista
      .map(
        (t) => `<article class="card" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <div class="mono" style="font-weight:700;font-size:14px">${V.esc(t.nome)}</div>
            <div class="muted" style="font-size:12px">${V.esc(t.categoria)} · ${V.esc(t.idioma)}</div>
          </div>
          ${V.chipStatus(t.status)}
        </div>
        <div class="card-soft tpl-preview">${V.fmtTemplate(t.corpo)}</div>
        ${t.motivo ? `<div style="font-size:12px;color:var(--perigo);background:var(--perigo-fundo);padding:8px 10px;border-radius:8px">Motivo: ${V.esc(t.motivo)}</div>` : ''}
        <div class="card-foot">
          <span class="mono muted" style="font-size:11px">Atualizado ${V.esc(t.atualizado)}</span>
          ${
            t.status === 'rejeitado'
              ? `<button type="button" class="btn btn-sm btn-soft" data-reenviar="${t.id}">Corrigir e reenviar</button>`
              : t.status === 'pendente'
                ? '<button type="button" class="btn btn-sm" disabled title="Disponível após aprovação da Meta">Aguardando Meta</button>'
                : '<a class="btn btn-sm btn-ghost" href="/campanhas">Usar em campanha</a>'
          }
        </div>
      </article>`,
      )
      .join('');

    grid.querySelectorAll('[data-reenviar]').forEach((b) =>
      b.addEventListener('click', async () => {
        const r = await V.api(`/api/templates/${b.dataset.reenviar}/reenviar`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
        if (!r.ok) {
          V.toast(r.erro || 'Erro ao reenviar.', 'err');
          return;
        }
        V.toast('Template corrigido e reenviado para revisão da Meta.');
        await carregar();
      }),
    );
  }

  function atualizarPrevia() {
    const corpo = document.getElementById('tpl-corpo')?.value || '';
    const prev = document.getElementById('tpl-previa-live');
    if (prev) {
      prev.innerHTML = `${V.fmtTemplate(corpo || 'Digite o corpo do template...')}<div class="bolha-meta"><span>prévia</span>${V.ticksHtml('lida')}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('tpl-corpo')?.addEventListener('input', atualizarPrevia);

    document.getElementById('btn-novo-tpl')?.addEventListener('click', () => {
      document.getElementById('tpl-nome').value = '';
      document.getElementById('f-tpl-nome').classList.remove('invalid');
      document.getElementById('f-tpl-corpo').classList.remove('invalid');
      atualizarPrevia();
      V.abrirModal('modal-tpl');
    });

    document.getElementById('btn-salvar-tpl')?.addEventListener('click', async () => {
      const nome = document.getElementById('tpl-nome').value.trim();
      const categoria = document.getElementById('tpl-cat').value;
      const corpo = document.getElementById('tpl-corpo').value.trim();
      const exemplos = (document.getElementById('tpl-exemplos')?.value || '')
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean);
      const r = await V.api('/api/templates', {
        method: 'POST',
        body: JSON.stringify({ nome, categoria, corpo, exemplos }),
      });
      if (!r.ok) {
        if (r.campo === 'nome') {
          document.getElementById('f-tpl-nome').classList.add('invalid');
          document.getElementById('err-tpl-nome').textContent = r.erro;
        } else {
          document.getElementById('f-tpl-corpo').classList.add('invalid');
          document.getElementById('err-tpl-corpo').textContent = r.erro;
        }
        return;
      }
      V.fecharModal('modal-tpl');
      V.toast(`Template "${r.nome}" enviado para a Meta (status: ${r.status}).`);
      await carregar();
    });

    document.getElementById('btn-sync-meta')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.classList.add('is-loading');
      btn.disabled = true;
      const r = await V.api('/api/templates/sincronizar', { method: 'POST' });
      btn.classList.remove('is-loading');
      btn.disabled = false;
      V.toast(r.ok ? r.mensagem : r.erro || 'Não foi possível sincronizar.', r.ok ? 'ok' : 'err');
      await carregar();
    });

    carregar();
  });
})();
