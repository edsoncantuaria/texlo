import type { Chave, Tradutor } from '../i18n';
import { escHtml } from './documento';
import { icone } from './icons';

const CONTATO = 'Ana Souza';

const MENSAGENS: Array<{ de: 'cliente' | 'empresa'; texto: Chave; hora: string }> = [
  { de: 'cliente', texto: 'hero.msg1', hora: '14:02' },
  { de: 'empresa', texto: 'hero.msg2', hora: '14:03' },
  { de: 'cliente', texto: 'hero.msg3', hora: '14:05' },
  { de: 'empresa', texto: 'hero.msg4', hora: '14:05' },
];

/** Três camadas sobrepostas: a passagem entre elas anima só opacity. */
const TICKS = `<span class="wa-ticks"><span class="wa-tick wa-enviada">${icone('check')}</span><span class="wa-tick wa-entregue">${icone('checks')}</span><span class="wa-tick wa-lida">${icone('checks')}</span></span>`;

/** Conversa de exemplo do hero: decorativa, com o texto inteiro no rótulo acessível. */
export function conversaHero(t: Tradutor): string {
  const transcricao = MENSAGENS.map(
    (m) => `${m.de === 'cliente' ? CONTATO : t('hero.empresa')}: ${t(m.texto)}`,
  ).join(' ');
  const bolhas = MENSAGENS.map(
    (m) => `<li class="wa-msg wa-${m.de}">
          <span>${t(m.texto)}</span>
          <span class="wa-meta"><span class="mono">${m.hora}</span>${m.de === 'empresa' ? TICKS : ''}</span>
        </li>`,
  ).join('');

  return `<figure class="wa">
      <div class="wa-painel" role="img" aria-label="${escHtml(`${t('hero.legenda')}. ${transcricao}`)}">
        <div class="wa-topo"><strong>${CONTATO}</strong><span>online</span></div>
        <ul class="wa-msgs">${bolhas}</ul>
      </div>
      <figcaption>${t('hero.legenda')}</figcaption>
    </figure>`;
}
