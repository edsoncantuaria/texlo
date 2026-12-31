import type { Chave } from '../i18n';
import { conversaHero } from './hero-conversa';
import { documento, marca, seletorIdioma, ticksHtml, type Pagina } from './documento';
import { icone, type NomeIcone } from './icons';

const ETAPAS = [
  ['enviada', 'sent'],
  ['entregue', 'delivered'],
  ['lida', 'read'],
  ['falha', 'failed'],
] as const;

const CAPACIDADES: Array<{ icone: NomeIcone; nome: Chave; texto: Chave }> = [
  { icone: 'inbox', nome: 'cap.inbox', texto: 'cap.inbox_texto' },
  { icone: 'templates', nome: 'cap.templates', texto: 'cap.templates_texto' },
  { icone: 'campanhas', nome: 'cap.campanhas', texto: 'cap.campanhas_texto' },
];

export function renderLandingPage(pagina: Pagina): string {
  const { t } = pagina;
  const head = `<meta name="description" content="${t('landing.descricao')}">
  <meta property="og:title" content="${t('landing.titulo')}">
  <meta property="og:description" content="${t('landing.descricao')}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Texlo">
  <meta property="og:image" content="/assets/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="/assets/og.png">`;

  const etapas = ETAPAS.map(
    ([estado, status]) => `<li data-etapa="${estado}">
        ${ticksHtml(t, estado)}
        <p>${t(`ciclo.${estado}`)}</p>
        <code class="mono">status: "${status}"</code>
      </li>`,
  ).join('');

  const capacidades = CAPACIDADES.map(
    (c) => `<li>
        ${icone(c.icone)}
        <h3>${t(c.nome)}</h3>
        <p>${t(c.texto)}</p>
      </li>`,
  ).join('');

  const corpo = `<header class="land-header land-inner">
    ${marca()}
    <div class="land-acoes">
      ${seletorIdioma(pagina)}
      <a class="btn btn-ghost btn-sm" href="/entrar">${t('conta.entrar')}</a>
    </div>
  </header>
  <main>
    <section class="abertura land-inner">
      <div class="abertura-texto">
        <h1>${t('landing.h1')}</h1>
        <p>${t('landing.lead')}</p>
        <a class="btn btn-primary btn-lg" href="/inbox">${t('landing.cta')}</a>
      </div>
      ${conversaHero(t)}
    </section>
    <section class="ciclo" aria-labelledby="ciclo-t">
      <div class="land-inner">
        <h2 id="ciclo-t">${t('ciclo.titulo')}</h2>
        <ol class="ciclo-etapas">${etapas}</ol>
      </div>
    </section>
    <section class="land-inner capacidades" aria-labelledby="cap-t">
      <h2 id="cap-t">${t('cap.titulo')}</h2>
      <ul>${capacidades}</ul>
    </section>
    <section class="land-inner fecho">
      <h2>${t('landing.final_titulo')}</h2>
      <p>${t('landing.final_texto')}</p>
      <a class="btn btn-primary btn-lg" href="/conectar">${t('landing.final_cta')}</a>
    </section>
  </main>
  <footer class="land-footer">
    <div class="land-inner">
      <div>${marca()}<p>${t('landing.rodape')}</p></div>
      ${seletorIdioma(pagina)}
    </div>
  </footer>`;

  return documento({ t, titulo: t('landing.titulo'), head, bodyAttrs: 'class="landing"', corpo });
}
