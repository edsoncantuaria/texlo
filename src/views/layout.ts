import type { Chave } from '../i18n';
import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { documento, escHtml, marca, seletorIdioma, type Pagina } from './documento';
import { icone, type NomeIcone } from './icons';

export { escHtml } from './documento';

export interface ContextoShell extends Pagina {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}

type Area = 'inbox' | 'templates' | 'campanhas' | 'automacoes' | 'metricas' | 'configuracoes';

const AREAS: Array<{ id: Area; rotulo: Chave; curto: Chave }> = [
  { id: 'inbox', rotulo: 'nav.inbox', curto: 'nav.inbox_curto' },
  { id: 'templates', rotulo: 'nav.templates', curto: 'nav.templates' },
  { id: 'campanhas', rotulo: 'nav.campanhas', curto: 'nav.campanhas' },
  { id: 'automacoes', rotulo: 'nav.automacoes', curto: 'nav.automacoes_curto' },
  { id: 'metricas', rotulo: 'nav.metricas', curto: 'nav.metricas' },
  { id: 'configuracoes', rotulo: 'nav.configuracoes', curto: 'nav.configuracoes' },
];

const atual = (ativa: boolean): string => (ativa ? ' class="active" aria-current="page"' : '');

function menuDaConta({ t, usuario }: ContextoShell): string {
  const item = (href: string, nome: NomeIcone, rotulo: Chave): string =>
    `<a class="conta-item" href="${href}">${icone(nome)}<span>${t(rotulo)}</span></a>`;
  return `<span class="info-wrap">
    <button type="button" class="info-btn avatar" aria-label="${t('conta.menu')}" aria-expanded="false">${escHtml(usuario.iniciais)}</button>
    <div class="info-pop conta-pop">
      <strong>${escHtml(usuario.nome)}</strong>
      <span class="muted">${escHtml(usuario.empresaNome)} · ${escHtml(usuario.email)}</span>
      ${item('/configuracoes', 'configuracoes', 'nav.configuracoes')}
      ${item('/conectar', 'conectar', 'nav.conectar')}
      ${item('/estados', 'estados', 'nav.estados')}
      <button type="button" class="conta-item" id="btn-logout">${icone('sair')}<span>${t('conta.sair')}</span></button>
    </div>
  </span>`;
}

export function renderAppShell(
  ctx: ContextoShell,
  pagina: {
    titulo: string;
    paginaAtiva: string;
    bodyHtml: string;
    scripts: string[];
    extraBodyAttrs?: string;
  },
): string {
  const { t, config, usuario, abertasCount } = ctx;
  const { titulo, paginaAtiva, bodyHtml, scripts, extraBodyAttrs } = pagina;

  const topo = AREAS.map(
    (a) =>
      `<a href="/${a.id}"${atual(a.id === paginaAtiva)}>${t(a.rotulo)}${a.id === 'inbox' && abertasCount ? `<span class="nav-badge" data-badge-inbox>${abertasCount}</span>` : ''}</a>`,
  ).join('');
  // Configurações fica no menu da conta no celular: cinco áreas com alvo confortável.
  const movel = AREAS.filter((a) => a.id !== 'configuracoes')
    .map(
      (a) =>
        `<a href="/${a.id}"${atual(a.id === paginaAtiva)}>${icone(a.id)}<span>${t(a.curto)}</span></a>`,
    )
    .join('');

  const corpo = `<header class="topbar">
    ${marca()}
    <nav class="top-nav" aria-label="${t('nav.principal')}">${topo}</nav>
    <div class="topbar-fim">
      <a class="num-pill" href="/conectar" aria-label="${t('topo.numero_titulo')}">
        <span>${escHtml(config.nomeExibicao || t('topo.sem_numero'))}</span>
        <span class="mono">${escHtml(config.numeroConectado)}</span>
      </a>
      ${seletorIdioma(ctx)}
      ${menuDaConta(ctx)}
    </div>
  </header>
  <div class="app-main">
    ${bodyHtml}
  </div>
  <nav class="mobile-nav" aria-label="${t('nav.movel')}">${movel}</nav>`;

  return documento({
    t,
    titulo: `${titulo} — Texlo`,
    bodyAttrs: `class="app" data-usuario="${escHtml(usuario.nome)}"${extraBodyAttrs ? ` ${extraBodyAttrs}` : ''}`,
    corpo,
    scripts: ['/js/texlo.js', ...scripts],
  });
}
