(function () {
  'use strict';
  const V = window.Texlo;
  if (!V) return;

  const t = V.t;
  let templates = [];
  let filtro = 'todos';

  async function carregar() {
    const grid = document.getElementById('tpl-grid');
    if (!templates.length) V.estado(grid, { tipo: 'carregando' });
    const r = await V.api('/api/templates');
    if (!r.ok) {
      V.erroArea(grid, r.erro, carregar);
      return;
    }
    templates = r.templates || [];
    render();
  }

  function renderFiltros() {
    const counts = {
      todos: templates.length,
      aprovado: templates.filter((m) => m.status === 'aprovado').length,
      pendente: templates.filter((m) => m.status === 'pendente').length,
      rejeitado: templates.filter((m) => m.status === 'rejeitado').length,
    };
    const defs = [
      ['todos', t('tpl.todos', { n: counts.todos })],
      ['aprovado', t('tpl.aprovados', { n: counts.aprovado })],
      ['pendente', t('tpl.pendentes', { n: counts.pendente })],
      ['rejeitado', t('tpl.rejeitados', { n: counts.rejeitado })],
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
    const lista = filtro === 'todos' ? templates : templates.filter((m) => m.status === filtro);
    const grid = document.getElementById('tpl-grid');
    if (!lista.length) {
      V.estado(grid, {
        tipo: 'vazio',
        texto: t('tpl.vazio'),
        acao: { rotulo: t('tpl.novo'), onClick: () => document.getElementById('btn-novo-tpl').click() },
      });
      return;
    }
    grid.innerHTML = lista
      .map(
        (m) => `<article class="card tpl-card">
        <div class="card-head">
          <div>
            <div class="mono tpl-nome">${V.esc(m.nome)}</div>
            <div class="muted">${V.esc(t(`categoria.${m.categoria}`))} · ${V.esc(m.idioma)}</div>
          </div>
          ${V.chipStatus(m.status)}
        </div>
        <div class="card-soft">${V.fmtTemplate(m.corpo)}</div>
        ${m.motivo ? `<div class="alerta alerta-erro">${V.esc(t('tpl.motivo', { motivo: m.motivo }))}</div>` : ''}
        <div class="card-foot">
          <span class="mono muted">${V.esc(t('tpl.atualizado', { data: m.atualizado }))}</span>
          ${
            m.status === 'rejeitado'
              ? `<button type="button" class="btn btn-sm btn-soft" data-reenviar="${m.id}">${t('tpl.reenviar')}</button>`
              : m.status === 'pendente'
                ? `<button type="button" class="btn btn-sm" disabled>${t('tpl.aguardando')}</button>`
                : `<a class="btn btn-sm btn-ghost" href="/campanhas">${t('tpl.usar')}</a>`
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
          V.toast(r.erro || t('tpl.erro_reenviar'), 'err');
          return;
        }
        V.toast(t('tpl.reenviado'));
        await carregar();
      }),
    );
  }

  function atualizarPrevia() {
    const corpo = document.getElementById('tpl-corpo')?.value || '';
    const prev = document.getElementById('tpl-previa-live');
    if (prev) {
      prev.innerHTML = `${V.fmtTemplate(corpo || t('tpl.digite'))}<div class="bolha-meta"><span>${t('comum.previa')}</span></div>`;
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
      V.toast(t('tpl.enviado', { nome: r.nome, status: t(`chip.${r.status}`) }));
      await carregar();
    });

    document.getElementById('btn-sync-meta')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.classList.add('is-loading');
      btn.disabled = true;
      const r = await V.api('/api/templates/sincronizar', { method: 'POST' });
      btn.classList.remove('is-loading');
      btn.disabled = false;
      V.toast(r.ok ? r.mensagem : r.erro || t('tpl.erro_sync'), r.ok ? 'ok' : 'err');
      await carregar();
    });

    carregar();
  });
})();
