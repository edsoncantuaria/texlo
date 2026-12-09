(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  const convId = document.body.dataset.convId || 'conv-1';
  let conv = null;
  let templates = [];
  let respostas = [];
  let tipoAtivo = new URLSearchParams(location.search).get('tipo') || 'texto';
  const ATENDENTES = ['Mariana Lopes', 'Rafael Souza', 'Júlia Mendes'];

  async function carregar() {
    const [rC, rT, rA] = await Promise.all([
      V.api('/api/conversas'),
      V.api('/api/templates'),
      V.api('/api/automacoes'),
    ]);
    if (rC.ok) conv = rC.conversas.find((x) => x.id === convId) || rC.conversas[0];
    if (rT.ok) templates = (rT.templates || []).filter((t) => t.status === 'aprovado');
    if (rA.ok) respostas = rA.respostasRapidas || [];
    renderTudo();
  }

  function renderTopo() {
    if (!conv) return;
    document.getElementById('det-nome').textContent = conv.contato;
    document.getElementById('det-tel').textContent = conv.telefone;
    document.getElementById('det-chip').innerHTML = V.chipStatus(conv.status);
    document.getElementById('det-toggle-status').textContent =
      conv.status === 'resolvida' ? 'Reabrir conversa' : 'Resolver conversa';

    const sel = document.getElementById('det-transf');
    sel.innerHTML = ATENDENTES.map(
      (a) => `<option value="${a}"${a === conv.atendente ? ' selected' : ''}>Atendente: ${a}</option>`,
    ).join('');

    const fio = document.getElementById('det-fio');
    fio.className = `fio-janela${conv.janelaUrgente ? ' urgente' : ''}`;
    fio.dataset.janelaMin = String(conv.janelaMinutos);
    fio.innerHTML = `
      <div class="fio-janela-label">
        <span>${conv.janelaAberta ? `Janela de 24h aberta · fecha em <strong class="mono" data-janela-tempo>${conv.janelaRestante}</strong>` : 'Janela de 24h encerrada — envie um template aprovado pela Meta'}</span>
      </div>
      <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(${V.janelaScale(conv.janelaPct)})"></div></div>`;
  }

  function renderMsgs() {
    if (!conv) return;
    const el = document.getElementById('det-msgs');
    el.innerHTML = conv.mensagens
      .map((m) => {
        if (m.de === 'nota') {
          return `<div class="bolha-row sistema"><div class="bolha bolha-nota"><strong>Nota interna:</strong> ${V.esc(m.texto)}<div class="bolha-meta"><span>${V.esc(m.hora)}</span></div></div></div>`;
        }
        return `<div class="bolha-row ${m.de === 'cliente' ? 'cliente' : 'minha'}">
          <div class="bolha ${m.de === 'cliente' ? 'bolha-cliente' : 'bolha-minha'}">
            ${m.midia ? `<div class="bolha-media"><span class="mono">${V.esc(m.midia)}</span></div>` : ''}
            ${m.teste ? '<span class="bolha-selo-teste">TESTE</span>' : ''}${V.esc(m.texto)}
            ${m.botoes ? `<div class="bolha-btns">${m.botoes.map((b) => `<span class="bolha-btn-item">${V.esc(b)}</span>`).join('')}</div>` : ''}
            <div class="bolha-meta"><span>${V.esc(m.hora)}</span>${m.de === 'minha' ? V.ticksHtml(m.estado || 'lida', Boolean(m.animando)) : ''}</div>
          </div>
        </div>`;
      })
      .join('');
    el.scrollTop = el.scrollHeight;
  }

  function obterPayload() {
    if (tipoAtivo === 'texto') {
      const v = document.getElementById('cf-texto')?.value.trim() || '';
      return { tipo: 'texto', texto: v || 'Pedido #1842 saiu para entrega agora!' };
    }
    if (tipoAtivo === 'template') {
      const id = document.getElementById('cf-tpl')?.value;
      const t = templates.find((x) => x.id === id) || templates[0];
      if (!t) return { tipo: 'template', texto: '' };
      const vars = Array.from(document.querySelectorAll('[data-tpl-var]')).map((el) => el.value.trim());
      let txt = t.corpo;
      vars.forEach((v, i) => {
        txt = txt.replaceAll(`{{${i + 1}}}`, v || t.exemplos[i] || `{{${i + 1}}}`);
      });
      return { tipo: 'template', templateId: t.id, variaveis: vars, texto: txt };
    }
    if (tipoAtivo === 'midia') {
      return {
        tipo: 'midia',
        midia: document.getElementById('cf-midia')?.value || 'cardapio-dezembro.pdf · 640 KB',
        texto: document.getElementById('cf-legenda')?.value.trim() || 'Arquivo anexado.',
      };
    }
    if (tipoAtivo === 'botoes') {
      return {
        tipo: 'botoes',
        texto: document.getElementById('cf-btxt')?.value.trim() || 'Como prefere receber?',
        botoes: [
          document.getElementById('cf-b1')?.value.trim() || 'Entrega em casa',
          document.getElementById('cf-b2')?.value.trim() || 'Retirar no balcão',
        ],
      };
    }
    return {
      tipo: 'lista',
      texto: document.getElementById('cf-ltxt')?.value.trim() || 'Escolha a categoria:',
      botoes: ['Pizzas tradicionais', 'Pizzas especiais', 'Bebidas'],
    };
  }

  function atualizarPrevia() {
    const p = obterPayload();
    const box = document.getElementById('det-previa');
    if (!box) return;
    box.innerHTML = `<div class="bolha bolha-minha">
      ${p.midia ? `<div class="bolha-media"><span class="mono">${V.esc(p.midia)}</span></div>` : ''}
      ${V.esc(p.texto)}
      ${p.botoes ? `<div class="bolha-btns">${p.botoes.map((b) => `<span class="bolha-btn-item">${V.esc(b)}</span>`).join('')}</div>` : ''}
      <div class="bolha-meta"><span>agora</span>${V.ticksHtml('lida')}</div>
    </div>`;
  }

  function renderVariaveisTpl() {
    const id = document.getElementById('cf-tpl')?.value;
    const t = templates.find((x) => x.id === id) || templates[0];
    const varsEl = document.getElementById('cf-tpl-vars');
    if (!t || !varsEl) return;
    varsEl.innerHTML = (t.exemplos || [])
      .map(
        (ex, i) =>
          `<div class="field"><label for="var-${i + 1}">Variável {{${i + 1}}}</label><input id="var-${i + 1}" data-tpl-var="${i + 1}" type="text" value="${V.esc(ex)}"></div>`,
      )
      .join('');
    varsEl.querySelectorAll('input').forEach((el) => el.addEventListener('input', atualizarPrevia));
    atualizarPrevia();
  }

  function renderComposer() {
    document.querySelectorAll('.msg-tab').forEach((b) => b.classList.toggle('active', b.dataset.tipo === tipoAtivo));
    const box = document.getElementById('composer-fields');
    if (tipoAtivo === 'texto') {
      box.innerHTML = `<textarea id="cf-texto" placeholder="Escreva a resposta..." ${conv && !conv.janelaAberta ? 'disabled' : ''}></textarea>`;
    } else if (tipoAtivo === 'template') {
      box.innerHTML = `
        <div class="field" style="margin-bottom:10px">
          <label for="cf-tpl">Template aprovado</label>
          <select id="cf-tpl">${templates.map((t) => `<option value="${t.id}">${V.esc(t.nome)} (${V.esc(t.categoria)})</option>`).join('')}</select>
        </div>
        <div class="grid-3" id="cf-tpl-vars" style="gap:8px"></div>`;
      document.getElementById('cf-tpl')?.addEventListener('change', renderVariaveisTpl);
      renderVariaveisTpl();
      return;
    } else if (tipoAtivo === 'midia') {
      box.innerHTML = `<div class="grid-2" style="gap:10px">
        <div class="field"><label for="cf-midia">Arquivo (demo)</label><select id="cf-midia"><option>cardapio-dezembro.pdf · 640 KB</option><option>pizza-forno-lenha.jpg · 310 KB</option></select></div>
        <div class="field"><label for="cf-legenda">Legenda</label><input id="cf-legenda" type="text" value="Segue o cardápio atualizado da Forno Alto."></div>
      </div>`;
    } else if (tipoAtivo === 'botoes') {
      box.innerHTML = `<div class="field" style="margin-bottom:8px"><label for="cf-btxt">Texto principal</label><input id="cf-btxt" type="text" value="Como prefere receber o pedido #1842?"></div>
        <div class="grid-2" style="gap:8px"><input id="cf-b1" type="text" value="Entrega em casa"><input id="cf-b2" type="text" value="Retirar no balcão"></div>`;
    } else {
      box.innerHTML = `<div class="field" style="margin-bottom:8px"><label for="cf-ltxt">Título da lista</label><input id="cf-ltxt" type="text" value="Escolha a categoria do cardápio:"></div>
        <div class="muted" style="font-size:12px">Opções: Pizzas tradicionais · Pizzas especiais · Bebidas</div>`;
    }
    box.querySelectorAll('input,select,textarea').forEach((el) => el.addEventListener('input', atualizarPrevia));
    atualizarPrevia();
  }

  function renderRR() {
    const rrBox = document.getElementById('det-rr');
    if (!rrBox) return;
    rrBox.innerHTML = respostas
      .map(
        (r) => `<button type="button" class="card-soft" style="text-align:left;cursor:pointer;padding:12px" data-rr="${V.esc(r.texto)}">
        <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px">
          <strong>${V.esc(r.titulo)}</strong><span class="mono" style="font-size:12px;color:var(--visto-escuro)">${V.esc(r.atalho)}</span>
        </div>
        <div class="muted" style="font-size:13px">${V.esc(r.texto)}</div>
      </button>`,
      )
      .join('');
    rrBox.querySelectorAll('[data-rr]').forEach((b) =>
      b.addEventListener('click', () => {
        tipoAtivo = 'texto';
        renderComposer();
        const tx = document.getElementById('cf-texto');
        if (tx) tx.value = b.dataset.rr;
        atualizarPrevia();
        V.toast('Resposta rápida aplicada.');
      }),
    );
  }

  function renderTudo() {
    renderTopo();
    renderMsgs();
    renderComposer();
    renderRR();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.msg-tab').forEach((b) =>
      b.addEventListener('click', () => {
        tipoAtivo = b.dataset.tipo;
        renderComposer();
      }),
    );
    document.getElementById('det-transf')?.addEventListener('change', async (e) => {
      await V.api(`/api/conversas/${convId}`, { method: 'PATCH', body: JSON.stringify({ atendente: e.target.value }) });
      V.toast(`Conversa transferida para ${e.target.value}.`);
    });
    document.getElementById('det-toggle-status')?.addEventListener('click', async () => {
      if (!conv) return;
      const prox = conv.status === 'resolvida' ? 'aberta' : 'resolvida';
      await V.api(`/api/conversas/${convId}`, { method: 'PATCH', body: JSON.stringify({ status: prox }) });
      V.toast(prox === 'resolvida' ? 'Conversa resolvida.' : 'Conversa reaberta.');
      await carregar();
    });
    document.getElementById('det-enviar')?.addEventListener('click', async () => {
      if (!V.exigirModoTeste('Envio de mensagem na conversa')) return;
      const p = obterPayload();
      const r = await V.api(`/api/conversas/${convId}/mensagens`, { method: 'POST', body: JSON.stringify(p) });
      if (!r.ok) {
        V.toast(r.erro || 'Erro ao enviar mensagem.', 'err');
        return;
      }
      V.toast('Mensagem enviada (modo teste).');
      await carregar();
      setTimeout(async () => {
        await V.api(`/api/mensagens/${r.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado: 'lida' }) });
        await carregar();
      }, 650);
    });
    carregar();
  });
})();
