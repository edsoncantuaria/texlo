import type { Chave, Tradutor } from '../i18n';
import { documento, escHtml, marca, seletorIdioma, ticksHtml, type Pagina } from './documento';

function authWrapper(pagina: Pagina, titulo: string, content: string): string {
  const { t } = pagina;
  return documento({
    t,
    titulo: `${titulo} — Texlo`,
    bodyAttrs: 'class="auth-body"',
    corpo: `<main class="card auth-card">
    <div class="auth-topo">${marca()}${seletorIdioma(pagina)}</div>
    ${content}
  </main>`,
    scripts: ['/js/texlo.js', '/js/auth.js'],
  });
}

const cabecalho = (t: Tradutor, h1: Chave, sub: Chave): string =>
  `<div><h1>${t(h1)}</h1><p class="muted">${t(sub)}</p></div>`;

const AVISOS =
  '<div class="auth-err" id="auth-err" role="alert"></div><div class="auth-ok" id="auth-ok" role="status"></div>';

function campo(
  t: Tradutor,
  opts: { id: string; rotulo: Chave; tipo: string; attrs?: string; exemplo?: Chave },
): string {
  const placeholder = opts.exemplo ? ` placeholder="${t(opts.exemplo)}"` : '';
  return `<div class="field"><label for="${opts.id}">${t(opts.rotulo)}</label><input id="${opts.id}" type="${opts.tipo}" required${placeholder} ${opts.attrs ?? ''}></div>`;
}

const formulario = (t: Tradutor, id: string, campos: string, acao: Chave): string =>
  `<form id="${id}" class="auth-form">${campos}<button type="submit" class="btn btn-primary">${t(acao)}</button></form>`;

export function renderLoginPage(pagina: Pagina): string {
  const { t } = pagina;
  const campos =
    campo(t, {
      id: 'login-email',
      rotulo: 'auth.email',
      tipo: 'email',
      attrs: 'autocomplete="email"',
      exemplo: 'auth.email_ex',
    }) +
    campo(t, {
      id: 'login-senha',
      rotulo: 'auth.senha',
      tipo: 'password',
      attrs: 'autocomplete="current-password"',
    });
  return authWrapper(
    pagina,
    t('auth.entrar_titulo'),
    `${cabecalho(t, 'auth.entrar_h1', 'auth.entrar_sub')}
    ${AVISOS}
    ${formulario(t, 'form-login', campos, 'auth.entrar_titulo')}
    <div class="auth-links"><a href="/recuperar">${t('auth.recuperar')}</a><a href="/cadastro">${t('auth.criar')}</a></div>`,
  );
}

export function renderCadastroPage(pagina: Pagina): string {
  const { t } = pagina;
  const campos =
    campo(t, {
      id: 'cad-nome',
      rotulo: 'auth.nome',
      tipo: 'text',
      attrs: 'autocomplete="name"',
    }) +
    campo(t, {
      id: 'cad-empresa',
      rotulo: 'auth.negocio',
      tipo: 'text',
      exemplo: 'auth.negocio_ex',
    }) +
    campo(t, {
      id: 'cad-email',
      rotulo: 'auth.email',
      tipo: 'email',
      attrs: 'autocomplete="email"',
      exemplo: 'auth.email_ex',
    }) +
    campo(t, {
      id: 'cad-senha',
      rotulo: 'auth.senha_min',
      tipo: 'password',
      attrs: 'minlength="6" autocomplete="new-password"',
    });
  return authWrapper(
    pagina,
    t('auth.criar'),
    `${cabecalho(t, 'auth.cadastro_h1', 'auth.cadastro_sub')}
    ${AVISOS}
    ${formulario(t, 'form-cadastro', campos, 'auth.criar')}
    <div class="auth-links"><a href="/entrar">${t('auth.ja_tem')}</a></div>`,
  );
}

export function renderRecuperarPage(pagina: Pagina, token?: string): string {
  const { t } = pagina;
  if (token) {
    const campos =
      `<input type="hidden" id="redef-token" value="${escHtml(token)}">` +
      campo(t, {
        id: 'redef-senha',
        rotulo: 'auth.nova_senha',
        tipo: 'password',
        attrs: 'minlength="6" autocomplete="new-password"',
      });
    return authWrapper(
      pagina,
      t('auth.redefinir_titulo'),
      `${cabecalho(t, 'auth.redefinir_h1', 'auth.redefinir_sub')}
      ${AVISOS}
      ${formulario(t, 'form-redefinir', campos, 'auth.salvar_senha')}`,
    );
  }
  const campos = campo(t, {
    id: 'rec-email',
    rotulo: 'auth.email_conta',
    tipo: 'email',
    exemplo: 'auth.email_ex',
  });
  return authWrapper(
    pagina,
    t('auth.recuperar'),
    `${cabecalho(t, 'auth.recuperar', 'auth.recuperar_sub')}
    ${AVISOS}
    ${formulario(t, 'form-recuperar', campos, 'auth.enviar_link')}
    <div class="auth-links"><a href="/entrar">${t('auth.voltar_login')}</a></div>`,
  );
}

export function render404Page(pagina: Pagina, path: string): string {
  const { t } = pagina;
  return documento({
    t,
    titulo: `${t('nf.titulo')} — Texlo`,
    bodyAttrs: 'class="auth-body"',
    corpo: `<main class="card auth-card pagina-404">
    <div class="auth-topo">${marca()}${seletorIdioma(pagina)}</div>
    <div class="bolha bolha-minha">
      GET <span class="mono">${escHtml(path)}</span>
      <div class="bolha-meta"><span class="mono">HTTP 404</span>${ticksHtml(t, 'falha').replace(t('tick.falha'), t('nf.nao_entregue'))}</div>
    </div>
    <div><h1>${t('nf.h1')}</h1><p class="muted">${t('nf.texto')}</p></div>
    <div class="page-actions">
      <a class="btn btn-primary" href="/inbox">${t('nf.voltar')}</a>
      <a class="btn" href="/">${t('nf.inicio')}</a>
    </div>
  </main>`,
  });
}
