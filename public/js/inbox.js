(function () {
  'use strict';
  const V = window.Visto;
  if (!V) return;

  let conversas = [];
  let respostasRapidas = [];
  let templatesAprovados = [];
  let filtroStatus = 'todas';
  let termoBusca = '';
  let ativaId = '';
  let modoNota = false;

  async function carregarDados() {
    const [rConv, rAut, rTpl] = await Promise.all([
      V.api('/api/conversas'),
      V.api('/api/automacoes'),
      V.api('/api/templates'),
    ]);
    if (rConv.ok) {
      conversas = rConv.conversas;
      if (!ativaId && conversas[0]) ativaId = conversas[0].id;
    }
    if (rAut.ok) respostasRapidas = rAut.respostasRapidas || [];
    if (rTpl.ok) templatesAprovados = (rTpl.templates || []).filter((t) => t.status === 'aprovado');
    renderTudo();
  }

  function previaHtml(c) {
    const p = c.previa;
    if (!p || !p.texto) return '<span class="conv-item-text">Sem mensagens</span>';
    if (p.daEquipe) {
      return `<span class="conv-item-you">Você:</span>${V.ticksHtml(p.estadoTick || 'lida', false)}<span class="conv-item-text">${V.esc(p.texto)}</span>`;
    }
    return `<span class="conv-item-text">${V.esc(p.texto)}</span>`;
  }

  function renderLista() {
    const abertas = conversas.filter((c) => c.status === 'aberta').length;
    const aguard = conversas.filter((c) => c.status === 'aguardando').length;
    const resolv = conversas.filter((c) => c.status === 'resolvida').length;
    const badge = document.getElementById('nav-badge-inbox');
    if (badge) badge.textContent = String(abertas + aguard);

    const defs = [
      ['todas', `Todas (${conversas.length})`],
      ['aberta', `Abertas (${abertas})`],
      ['aguardando', `Aguardando (${aguard})`],
      ['resolvida', `Resolvidas (${resolv})`],
    ];
    const fBox = document.getElementById('inbox-filtros');
    fBox.innerHTML = defs
      .map(
        ([id, lbl]) =>
          `<button type="button" class="filter-pill${filtroStatus === id ? ' active' : ''}" data-filtro="${id}">${lbl}</button>`,
      )
      .join('');
    fBox.querySelectorAll('[data-filtro]').forEach((b) =>
      b.addEventListener('click', () => {
        filtroStatus = b.dataset.filtro;
        renderLista();
      }),
    );

    const filtradas = conversas.filter((c) => {
      if (filtroStatus !== 'todas' && c.status !== filtroStatus) return false;
      if (termoBusca) {
        const q = termoBusca.toLowerCase();
        return (
          c.contato.toLowerCase().includes(q) ||
          c.telefone.toLowerCase().includes(q) ||
          (c.previa?.texto || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const listEl = document.getElementById('conv-list');
    if (!filtradas.length) {
      listEl.innerHTML =
        '<div style="padding:24px;text-align:center" class="muted">Nenhuma conversa encontrada com este filtro.</div>';
      return;
    }
    listEl.innerHTML = filtradas
      .map(
        (c) => `<button type="button" class="conv-item${c.id === ativaId ? ' active' : ''}" data-conv="${c.id}">
        <div class="conv-item-top">
          <span class="conv-item-name">${V.esc(c.contato)}</span>
          <span class="conv-item-time">${V.esc(c.previa?.hora || '')}</span>
        </div>
        <div class="conv-item-prev">${previaHtml(c)}</div>
        <div class="conv-item-foot">
          ${V.chipStatus(c.status)}
          <span class="muted" style="font-size:12px">${V.esc(c.atendente.split(' ')[0])}</span>
        </div>
      </button>`,
      )
      .join('');
    listEl.querySelectorAll('[data-conv]').forEach((b) =>
      b.addEventListener('click', () => {
        ativaId = b.dataset.conv;
        document.getElementById('inbox-wrap')?.classList.add('mobile-chat-open');
        renderTudo();
      }),
    );
  }

  function renderChat() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    if (!c) return;
    const linkDet = document.getElementById('link-conversa-detalhe');
    if (linkDet) linkDet.href = `/conversa/${c.id}`;

    const head = document.getElementById('chat-head');
    head.innerHTML = `
      <div class="chat-head-contact">
        <div style="display:flex;align-items:center;gap:10px">
          <button type="button" class="btn btn-sm btn-ghost" id="btn-voltar-lista" style="display:none">Voltar</button>
          <strong>${V.esc(c.contato)}</strong>
          <span class="mono muted" style="font-size:12px">${V.esc(c.telefone)}</span>
        </div>
        <div class="fio-janela${c.janelaUrgente ? ' urgente' : ''}" data-janela-min="${c.janelaMinutos}">
          <div class="fio-janela-label">
            <span>${c.janelaAberta ? `Janela aberta · fecha em <strong class="mono" data-janela-tempo>${c.janelaRestante}</strong>` : 'Janela de 24h encerrada · somente template aprovado'}</span>
          </div>
          <div class="fio-janela-bar"><div class="fio-janela-fill" style="transform:scaleX(${V.janelaScale(c.janelaPct)})"></div></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${V.chipStatus(c.status)}
        ${c.status !== 'resolvida' ? '<button type="button" class="btn btn-sm btn-primary" id="btn-resolver-conv">Resolver</button>' : '<button type="button" class="btn btn-sm" id="btn-reabrir-conv">Reabrir</button>'}
      </div>`;

    if (window.innerWidth <= 900) {
      const bv = document.getElementById('btn-voltar-lista');
      if (bv) {
        bv.style.display = 'inline-flex';
        bv.onclick = () => document.getElementById('inbox-wrap')?.classList.remove('mobile-chat-open');
      }
    }

    const alterarStatus = async (st) => {
      await V.api(`/api/conversas/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: st }) });
      V.toast(st === 'resolvida' ? `Conversa com ${c.contato} resolvida.` : `Conversa reaberta.`);
      await carregarDados();
    };
    document.getElementById('btn-resolver-conv')?.addEventListener('click', () => alterarStatus('resolvida'));
    document.getElementById('btn-reabrir-conv')?.addEventListener('click', () => alterarStatus('aberta'));

    const msgsEl = document.getElementById('chat-messages');
    msgsEl.innerHTML = c.mensagens
      .map((m) => {
        if (m.de === 'nota') {
          return `<div class="bolha-row sistema"><div class="bolha bolha-nota"><strong>Nota interna (${V.esc(m.autor || 'Equipe')}):</strong> ${V.esc(m.texto)}<div class="bolha-meta"><span>${V.esc(m.hora)}</span></div></div></div>`;
        }
        const cls = m.de === 'cliente' ? 'cliente' : 'minha';
        const bCls = m.de === 'cliente' ? 'bolha-cliente' : 'bolha-minha';
        return `<div class="bolha-row ${cls}"><div class="bolha ${bCls}">
          ${m.midia ? `<div class="bolha-media"><span class="mono">${V.esc(m.midia)}</span></div>` : ''}
          ${m.teste ? '<span class="bolha-selo-teste">TESTE</span>' : ''}${V.esc(m.texto)}
          ${m.botoes ? `<div class="bolha-btns">${m.botoes.map((bt) => `<span class="bolha-btn-item">${V.esc(bt)}</span>`).join('')}</div>` : ''}
          <div class="bolha-meta"><span>${V.esc(m.hora)}</span>${m.de === 'minha' ? V.ticksHtml(m.estado || 'lida', Boolean(m.animando)) : ''}</div>
        </div></div>`;
      })
      .join('');
    msgsEl.scrollTop = msgsEl.scrollHeight;

    const avisoJanela = document.getElementById('inbox-janela-aviso');
    const inp = document.getElementById('inbox-input');
    if (avisoJanela && inp) {
      avisoJanela.style.display = c.janelaAberta ? 'none' : 'flex';
      inp.disabled = !c.janelaAberta && !modoNota;
    }
  }

  function renderContato() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    if (window.VistoInboxContato) window.VistoInboxContato(c, carregarDados);
  }

  function renderTudo() {
    renderLista();
    renderChat();
    renderContato();
  }

  async function enviarMensagem() {
    const c = conversas.find((x) => x.id === ativaId) || conversas[0];
    const inp = document.getElementById('inbox-input');
    const texto = inp.value.trim();
    if (!c || !texto) {
      V.toast('Digite uma mensagem antes de enviar.', 'err');
      return;
    }
    if (!modoNota && !V.exigirModoTeste('Envio de mensagem pelo inbox')) return;

    const r = await V.api(`/api/conversas/${c.id}/mensagens`, {
      method: 'POST',
      body: JSON.stringify({ tipo: modoNota ? 'nota' : 'texto', texto }),
    });
    if (!r.ok) {
      V.toast(r.erro || 'Não foi possível enviar.', 'err');
      return;
    }
    inp.value = '';
    if (modoNota) {
      modoNota = false;
      document.getElementById('btn-inserir-nota')?.classList.remove('active');
      inp.placeholder = 'Escreva uma resposta ou digite / para atalhos...';
      V.toast('Nota interna registrada.');
      await carregarDados();
      return;
    }
    V.toast('Mensagem enviada (modo teste).');
    await carregarDados();
    const convAtual = conversas.find((x) => x.id === c.id);
    const ult = convAtual?.mensagens[convAtual.mensagens.length - 1];
    if (ult) {
      ult.animando = true;
      renderChat();
    }
    setTimeout(async () => {
      await V.api(`/api/mensagens/${r.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado: 'entregue' }) });
    }, 300);
    setTimeout(async () => {
      await V.api(`/api/mensagens/${r.id}/estado`, { method: 'PATCH', body: JSON.stringify({ estado: 'lida' }) });
      await carregarDados();
    }, 700);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('inbox-busca')?.addEventListener('input', (e) => {
      termoBusca = e.target.value.trim();
      renderLista();
    });

    const inp = document.getElementById('inbox-input');
    const rrPop = document.getElementById('rr-popup');
    inp?.addEventListener('input', () => {
      if (!rrPop) return;
      const val = inp.value;
      if (val.startsWith('/')) {
        const q = val.toLowerCase();
        const matches = respostasRapidas.filter((r) => r.atalho.toLowerCase().includes(q));
        rrPop.innerHTML = matches
          .map(
            (r) =>
              `<button type="button" data-rr-txt="${V.esc(r.texto)}"><span class="mono" style="color:var(--visto-escuro)">${V.esc(r.atalho)}</span><span class="muted" style="font-size:12px">${V.esc(r.titulo)}</span></button>`,
          )
          .join('');
        rrPop.classList.toggle('open', matches.length > 0);
        rrPop.querySelectorAll('[data-rr-txt]').forEach((b) =>
          b.addEventListener('click', () => {
            inp.value = b.dataset.rrTxt;
            rrPop.classList.remove('open');
            inp.focus();
          }),
        );
      } else {
        rrPop.classList.remove('open');
      }
    });

    document.getElementById('btn-inserir-tpl')?.addEventListener('click', () => {
      const c = conversas.find((x) => x.id === ativaId) || conversas[0];
      if (!c) return;
      const tpl = templatesAprovados[0];
      if (tpl && !c.janelaAberta) {
        location.href = `/conversa/${c.id}?tipo=template`;
        return;
      }
      inp.value = `Olá ${c.contato.split(' ')[0]}, seu pedido saiu do forno e está a caminho.`;
      inp.focus();
      V.toast('Template "saiu_para_entrega" preenchido.');
    });

    document.getElementById('btn-inserir-midia')?.addEventListener('click', () => {
      const c = conversas.find((x) => x.id === ativaId) || conversas[0];
      if (c) location.href = `/conversa/${c.id}?tipo=midia`;
    });

    document.getElementById('btn-inserir-nota')?.addEventListener('click', (e) => {
      modoNota = !modoNota;
      e.currentTarget.classList.toggle('active', modoNota);
      inp.disabled = false;
      inp.placeholder = modoNota
        ? 'Escreva uma nota interna (visível só para a equipe)...'
        : 'Escreva uma resposta ou digite / para atalhos...';
    });

    document.getElementById('btn-enviar-msg')?.addEventListener('click', enviarMensagem);
    carregarDados();
  });
})();
