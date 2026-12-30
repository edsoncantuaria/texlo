import type { Chave, Tradutor } from '../i18n';
import { renderAppShell, type ContextoShell } from './layout';

function cartao(
  t: Tradutor,
  opts: { titulo: Chave; tag: Chave; classe: string; id?: string; corpo: string },
): string {
  const id = opts.id ? ` id="${opts.id}"` : '';
  return `<article class="card pilha">
        <div class="card-head"><h2 class="card-title">${t(opts.titulo)}</h2><span class="chip ${opts.classe}"${id}>${t(opts.tag)}</span></div>
        ${opts.corpo}
      </article>`;
}

const vazio = (t: Tradutor, titulo: Chave, texto: Chave, acao = ''): string =>
  `<div class="estado"><strong>${t(titulo)}</strong><p class="muted">${t(texto)}</p>${acao}</div>`;

export function renderEstadosPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const botao = (id: string, rotulo: Chave, classe = ''): string =>
    `<button type="button" class="btn btn-sm ${classe}" id="${id}">${t(rotulo)}</button>`;

  const cartoes = [
    cartao(t, {
      titulo: 'est.t1',
      tag: 'est.t1_tag',
      classe: 'chip-neutro',
      corpo: vazio(
        t,
        'est.t1_titulo',
        'est.t1_texto',
        `<a class="btn btn-primary btn-sm" href="/conectar">${t('est.t1_cta')}</a>`,
      ),
    }),
    cartao(t, {
      titulo: 'est.t2',
      tag: 'est.t2_tag',
      classe: 'chip-neutro',
      corpo: vazio(
        t,
        'est.t2_titulo',
        'est.t2_texto',
        botao('btn-limpar-filtro-est', 'est.t2_cta'),
      ),
    }),
    cartao(t, {
      titulo: 'est.t3',
      tag: 'est.t3_tag',
      classe: 'chip-resolvida',
      corpo: vazio(t, 'est.t3_titulo', 'est.t3_texto'),
    }),
    cartao(t, {
      titulo: 'est.t4',
      tag: 'est.t4_tag',
      classe: 'chip-aberta',
      corpo: `<div class="pilha" aria-hidden="true"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>${botao('btn-sim-load', 'est.t4_cta')}`,
    }),
    cartao(t, {
      titulo: 'est.t5',
      tag: 'est.t5_tag',
      classe: 'chip-erro',
      id: 'est-err-chip',
      corpo: `<div id="est-err-box" class="alerta alerta-erro"><strong>${t('est.t5_titulo')}</strong><p>${t('est.t5_texto')}</p><span class="mono">${t('est.t5_codigo')}</span></div>${botao('btn-retry-503', 'comum.tentar', 'btn-primary')}`,
    }),
    cartao(t, {
      titulo: 'est.t6',
      tag: 'est.t6_tag',
      classe: 'chip-erro',
      corpo: `<div class="field invalid" id="est-campo-tel"><label for="est-tel-inp">${t('est.t6_campo')}</label><input id="est-tel-inp" class="mono" type="text" value="1198765"><span class="err-msg">${t('est.t6_erro')}</span></div>${botao('btn-corrigir-tel', 'est.t6_cta')}`,
    }),
    cartao(t, {
      titulo: 'est.t7',
      tag: 'est.t7_tag',
      classe: 'chip-aguardando',
      id: 'est-parc-chip',
      corpo: `<p class="muted" id="est-parc-txt">${t('est.t7_texto')}</p>${botao('btn-reenviar-parc', 'est.t7_cta', 'btn-soft')}`,
    }),
    cartao(t, {
      titulo: 'est.t8',
      tag: 'est.t8_off',
      classe: 'chip-aguardando',
      id: 'est-off-chip',
      corpo: `<p class="muted" id="est-off-txt">${t('est.t8_off_texto')}</p>${botao('btn-toggle-off', 'est.t8_reconectar')}`,
    }),
    cartao(t, {
      titulo: 'est.t9',
      tag: 'est.t9_tag',
      classe: 'chip-neutro',
      corpo: `<p class="muted">${t('est.t9_texto')}</p><button type="button" class="btn btn-sm" disabled>${t('est.t9_cta')}</button>`,
    }),
    cartao(t, {
      titulo: 'est.t10',
      tag: 'tick.lida',
      classe: 'chip-ok',
      corpo: `<div class="previa"><div class="bolha bolha-minha">${t('est.t10_texto')}<div class="bolha-meta"><span class="mono">17:25</span><span id="est-suc-tick"></span></div></div></div>${botao('btn-replay-est', 'est.t10_cta', 'btn-primary')}`,
    }),
  ].join('');

  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('nav.estados')}</h1>
        <p class="page-sub">${t('est.sub')}</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn-primary" id="btn-toast-demo">${t('est.toast_btn')}</button>
      </div>
    </div>
    <section class="grid-2">${cartoes}</section>
  </main>`;

  return renderAppShell(ctx, {
    titulo: t('nav.estados'),
    paginaAtiva: 'estados',
    bodyHtml,
    scripts: ['/js/estados.js'],
  });
}
