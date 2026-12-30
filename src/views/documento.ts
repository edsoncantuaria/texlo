import { DICIONARIOS, type Tradutor } from '../i18n';
import { TRACOS, icone } from './icons';

export interface Pagina {
  t: Tradutor;
  /** URL da requisição: o seletor de idioma preserva caminho e parâmetros. */
  url: string;
}

export const LOGO_SVG =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="4" fill="#312E81"/><path d="M9 10h14M16 10v13" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><circle cx="23.5" cy="23.5" r="2.5" fill="#E7E6F6"/></svg>';

const FOLHAS = [
  'base',
  'controles',
  'paineis',
  'mensagens',
  'shell',
  'paginas',
  'landing',
  'movimento',
  'responsivo',
];

const CSS_LINKS = FOLHAS.map(
  (nome) => `<link rel="stylesheet" href="/css/texlo-${nome}.css">`,
).join('\n  ');

export function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const marca = (rotulo = 'Texlo'): string =>
  `<a class="brand" href="/" aria-label="${rotulo}"><span class="brand-mark">${LOGO_SVG}</span><span>Texlo</span></a>`;

const ICONE_DO_ESTADO = {
  enviada: 'check',
  entregue: 'checks',
  lida: 'checks',
  falha: 'x',
} as const;

/** Estado de mensagem no servidor: sempre ícone + rótulo (espelha V.ticksHtml no cliente). */
export function ticksHtml(t: Tradutor, estado: keyof typeof ICONE_DO_ESTADO): string {
  return `<span class="ticks" data-estado="${estado}">${icone(ICONE_DO_ESTADO[estado])}<span class="ticks-rotulo">${t(`tick.${estado}`)}</span></span>`;
}

const BANDEIRAS = [
  ['en', 'us', 'idioma.en'],
  ['pt-BR', 'br', 'idioma.pt'],
  ['es', 'es', 'idioma.es'],
] as const;

export function seletorIdioma({ t, url }: Pagina): string {
  const links = BANDEIRAS.map(([locale, pais, rotulo]) => {
    const destino = new URL(url);
    destino.searchParams.set('lang', locale);
    const atual = locale === t.locale ? ' aria-current="true"' : '';
    return `<a href="${escHtml(destino.pathname + destino.search)}" hreflang="${locale}" lang="${locale}" aria-label="${t(rotulo)}"${atual}><img src="/flags/${pais}.svg" alt="" width="22" height="16"></a>`;
  }).join('');
  return `<nav class="idiomas" aria-label="${t('idioma.rotulo')}">${links}</nav>`;
}

/** Dicionário e ícones do idioma ativo para os scripts do navegador. */
function dadosDoCliente(t: Tradutor): string {
  const dados = { locale: t.locale, dic: DICIONARIOS[t.locale], icons: TRACOS };
  return `<script type="application/json" id="i18n">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>`;
}

export function documento(opts: {
  t: Tradutor;
  titulo: string;
  head?: string;
  bodyAttrs?: string;
  corpo: string;
  scripts?: string[];
}): string {
  const { t, titulo, head = '', bodyAttrs = '', corpo, scripts } = opts;
  const js = scripts
    ? `${dadosDoCliente(t)}\n  ${scripts.map((s) => `<script src="${s}"></script>`).join('\n  ')}`
    : '';
  return `<!doctype html>
<html lang="${t.locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escHtml(titulo)}</title>
  <meta name="theme-color" content="#F5F6FA">
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
  ${head}
  ${CSS_LINKS}
</head>
<body${bodyAttrs ? ` ${bodyAttrs}` : ''}>
  ${corpo}
  ${js}
</body>
</html>`;
}
