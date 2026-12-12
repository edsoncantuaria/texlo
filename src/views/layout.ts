import type { ConfiguracaoMeta, UsuarioContext } from '../types';

export const LOGO_SVG =
  '<svg viewBox="0 0 24 24" fill="none"><path d="M3.5 12.8 8.2 17.5 16.5 6.5" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.8 15.2 12.6 17.5 20.8 6.5" stroke="#E3F0F7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const NAV_ICONS: Record<string, string> = {
  inbox:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 3V7a2 2 0 0 1 2-2Z"/></svg>',
  templates:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h3"/></svg>',
  campanhas:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1Z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/></svg>',
  automacoes:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="14" width="7" height="6" rx="1.5"/><path d="M10 7h4a2 2 0 0 1 2 2v5"/></svg>',
  metricas:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><rect x="6" y="11" width="3" height="8" rx="1"/><rect x="11" y="7" width="3" height="12" rx="1"/><rect x="16" y="4" width="3" height="15" rx="1"/></svg>',
  configuracoes:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  conectar:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.5 1.5"/><path d="M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.5-1.5"/></svg>',
  estados:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
};

export function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderAppShell(opts: {
  titulo: string;
  paginaAtiva: string;
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
  bodyHtml: string;
  scriptSrc?: string;
  extraBodyAttrs?: string;
}): string {
  const {
    titulo,
    paginaAtiva,
    usuario,
    config,
    abertasCount,
    bodyHtml,
    scriptSrc,
    extraBodyAttrs,
  } = opts;
  const links = [
    { id: 'inbox', href: '/inbox', label: 'Inbox', badge: abertasCount },
    { id: 'templates', href: '/templates', label: 'Templates' },
    { id: 'campanhas', href: '/campanhas', label: 'Campanhas' },
    { id: 'automacoes', href: '/automacoes', label: 'Automações' },
    { id: 'metricas', href: '/metricas', label: 'Métricas' },
    { id: 'configuracoes', href: '/configuracoes', label: 'Configurações' },
  ];
  const extras = [
    { id: 'conectar', href: '/conectar', label: 'Conectar número' },
    { id: 'estados', href: '/estados', label: 'Estados do app' },
  ];
  const mobileLinks = [
    links[0]!,
    links[1]!,
    links[2]!,
    links[4]!,
    { ...links[5]!, label: 'Config.' },
  ];

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escHtml(titulo)} — Texlo</title>
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  <link rel="stylesheet" href="/css/visto.css">
  <link rel="stylesheet" href="/css/visto-app.css">
</head>
<body data-usuario="${escHtml(usuario.nome)}"${extraBodyAttrs ? ` ${extraBodyAttrs}` : ''}>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="sidebar-head">
        <a class="brand" href="/">
          <span class="brand-mark">${LOGO_SVG}</span>
          <span>Texlo</span>
          <span class="brand-tag">WhatsApp Cloud API</span>
        </a>
      </div>
      <nav class="sidebar-nav" aria-label="Navegação principal">
        ${links
          .map(
            (
              l,
            ) => `<a class="nav-link${l.id === paginaAtiva ? ' active' : ''}" href="${l.href}"${l.id === paginaAtiva ? ' aria-current="page"' : ''}>
          ${NAV_ICONS[l.id] ?? ''}
          <span>${l.label}</span>
          ${l.badge ? `<span class="nav-badge" id="nav-badge-inbox">${l.badge}</span>` : ''}
        </a>`,
          )
          .join('')}
        <div class="nav-sep"></div>
        ${extras
          .map(
            (
              l,
            ) => `<a class="nav-link${l.id === paginaAtiva ? ' active' : ''}" href="${l.href}"${l.id === paginaAtiva ? ' aria-current="page"' : ''}>
          ${NAV_ICONS[l.id] ?? ''}
          <span>${l.label}</span>
        </a>`,
          )
          .join('')}
      </nav>
      <div class="sidebar-foot">
        <span class="avatar">${escHtml(usuario.iniciais)}</span>
        <div style="min-width:0;flex:1">
          <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(usuario.nome)}</div>
          <div class="muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(usuario.empresaNome)}</div>
        </div>
        ${usuario.authenticated ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-logout" title="Sair">Sair</button>' : '<a class="btn btn-ghost btn-sm" href="/entrar">Entrar</a>'}
      </div>
    </aside>

    <div class="app-main">
      <header class="topbar">
        <div class="topbar-left">
          <span class="topbar-title">${escHtml(titulo)}</span>
          <span class="num-pill" title="Número conectado">
            <span class="num-dot" aria-hidden="true"></span>
            <span>${escHtml(config.nomeExibicao || 'Número não conectado')}</span>
            <span class="mono muted">${escHtml(config.numeroConectado)}</span>
          </span>
        </div>
      </header>
      ${bodyHtml}
    </div>
  </div>

  <nav class="mobile-nav" aria-label="Navegação móvel">
    ${mobileLinks
      .map(
        (l) => `<a href="${l.href}" class="${l.id === paginaAtiva ? 'active' : ''}">
      ${NAV_ICONS[l.id] ?? ''}<span>${l.label}</span>
    </a>`,
      )
      .join('')}
  </nav>

  <script src="/js/texlo.js"></script>
  ${scriptSrc ? `<script src="${scriptSrc}"></script>` : ''}
</body>
</html>`;
}
