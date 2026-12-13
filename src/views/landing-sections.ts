import planosConfig from '../../config/planos.json';
import type { PlanoItem } from '../types';
import { escHtml } from './layout';

const MODULOS = [
  [
    'Inbox e janela de 24h',
    'Atribuição de atendente, notas internas e respostas rápidas.',
    'routes/inbox.ts · whatsapp/janela.ts',
    '/inbox',
  ],
  [
    'Templates',
    'Envio para aprovação da Meta e sincronização do status.',
    'routes/templates.ts · whatsapp/templates.ts',
    '/templates',
  ],
  [
    'Campanhas',
    'Somente contatos com opt-in; o destinatário é reservado antes do envio.',
    'whatsapp/campanha-envio.ts',
    '/campanhas',
  ],
  [
    'Automações',
    'Palavra-chave, fora de horário e passagem para atendente.',
    'whatsapp/automacoes.ts',
    '/automacoes',
  ],
  [
    'Métricas',
    'Entrega, leitura e resposta calculadas das mensagens, com CSV.',
    'routes/metricas-queries.ts',
    '/metricas',
  ],
  [
    'Webhook',
    'HMAC-SHA256, idempotência por evento e log consultável.',
    'routes/webhooks.ts · whatsapp/webhook.ts',
    '/configuracoes',
  ],
  [
    'Acesso e auditoria',
    'PBKDF2, sessão httpOnly, limite de tentativas e trilha de ações.',
    'auth.ts · auditoria.ts',
    '/entrar',
  ],
];

const PASSOS = [
  ['Clonar e instalar', 'Node 24 e uma conta Cloudflare.', 'npm ci\ncp .env.example .dev.vars'],
  [
    'Subir localmente',
    'D1 local; o seed é opcional e você escolhe o login.',
    'npm run db:migrate:local\nnpm run dev',
  ],
  [
    'Trocar marca e tema',
    'Tokens de cor em um arquivo; marca e índice em outro.',
    'public/css/texlo-base.css\nsrc/views/layout.ts',
  ],
  ['Estender', 'Regras puras ficam em src/whatsapp, sem framework.', 'src/whatsapp/\ntest/unit/'],
];

const VARIAVEIS = [
  ['APP_URL, ALLOW_SIGNUP', 'URL pública e abertura de cadastro além da primeira conta.'],
  ['META_APP_ID, META_APP_SECRET', 'App da Meta; o segredo valida a assinatura do webhook.'],
  ['META_WABA_ID, META_PHONE_NUMBER_ID', 'Conta do WhatsApp Business e número de envio.'],
  ['META_ACCESS_TOKEN', 'Token permanente de usuário do sistema.'],
  ['META_WEBHOOK_VERIFY_TOKEN', 'Texto aleatório que você define para o desafio do webhook.'],
  ['SMTP_HOST, SMTP_PORT, SMTP_FROM, SMTP_USER, SMTP_PASS', 'Recuperação de senha por e-mail.'],
];

const LIMITES = [
  [
    'Um número por deploy',
    'A primeira conta é a dona do número; não há inbox compartilhado entre logins.',
  ],
  ['Sem API não oficial', 'Nada de automação do WhatsApp Web ou sessão por QR code.'],
  ['Sem envio de mídia', 'Mídia recebida aparece como aviso para abrir no aplicativo.'],
  ['Sem cobrança', 'Não há processamento de pagamento.'],
];

const DUVIDAS = [
  [
    'Por que existe a janela de 24 horas?',
    'Na Cloud API, texto livre só é aceito até 24 horas depois da última mensagem da pessoa. Depois disso o envio exige um template aprovado pela Meta.',
  ],
  [
    'O que acontece sem as credenciais?',
    'O envio é recusado com um erro que lista as variáveis ausentes. Nada é simulado fora dos testes.',
  ],
  [
    'Posso trocar o provedor?',
    'O envio passa pela interface WhatsAppProvider em src/whatsapp/meta-client.ts. Os testes usam dublês que vivem apenas em test/.',
  ],
];

function secao(id: string, titulo: string, sub: string, corpo: string): string {
  return `<section class="land-section" id="${id}">
      <div class="land-inner" data-rev>
        <div class="sec-head"><h2>${titulo}</h2><p>${sub}</p></div>
        ${corpo}
      </div>
    </section>`;
}

export function renderLandingSecoes(): string {
  const planos = planosConfig.planos as PlanoItem[];

  /** Módulos como protocolos numerados: folhas picotadas empilhadas sobre o campo. */
  const modulos = `<ol class="protocolos" aria-label="Módulos numerados">
    ${MODULOS.map(
      ([nome, texto, arquivo, href], i) => `<li class="folha selo-picotado protocolo-item">
      <span class="mono protocolo-indice" aria-hidden="true">0${i + 1}</span>
      <div class="protocolo-corpo">
        <div class="protocolo-linha"><h3>${nome}</h3><a class="btn btn-sm btn-ghost" href="${href}" aria-label="Abrir ${nome}">Abrir ${nome}</a></div>
        <p class="muted">${texto}</p>
        <code class="mono">${arquivo}</code>
      </div>
    </li>`,
    ).join('')}
  </ol>`;

  const passos = `<ol class="passos">
    ${PASSOS.map(
      ([nome, texto, comando]) =>
        `<li><h3>${nome}</h3><p class="muted">${texto}</p><pre class="mono">${comando}</pre></li>`,
    ).join('')}
  </ol>`;

  const variaveis = `<div class="folha selo-picotado">
    <dl class="variaveis">
      ${VARIAVEIS.map(([nome, texto]) => `<div><dt class="mono">${nome}</dt><dd>${texto}</dd></div>`).join('')}
    </dl>
  </div>`;

  /** Pontos de partida: protocolos numerados, destaque marcado por selo. */
  const pontos = `<ol class="protocolos" aria-label="Pontos de partida">
    ${planos
      .map(
        (p, i) => `<li class="folha selo-picotado protocolo-item${p.destaque ? ' destaque' : ''}">
      <span class="mono protocolo-indice" aria-hidden="true">0${i + 1}</span>
      <div class="protocolo-corpo">
        <div class="protocolo-linha"><h3>${escHtml(p.nome)}</h3>${p.badge ? `<span class="chip chip-neutro">${escHtml(p.badge)}</span>` : ''}</div>
        <p class="pontos-rotulo">${escHtml(p.precoLabel)}</p>
        <p class="mono muted">${escHtml(p.periodo)}</p>
        <p class="muted">${escHtml(p.descricao)}</p>
        <a class="btn btn-sm${p.destaque ? ' btn-primary' : ''}" href="${escHtml(p.href)}">${escHtml(p.cta)}</a>
      </div>
    </li>`,
      )
      .join('')}
  </ol>`;

  const limites = `<ul class="limites">
    ${LIMITES.map(([nome, texto]) => `<li><h3>${nome}</h3><p>${texto}</p></li>`).join('')}
  </ul>`;

  const faq = `<div class="faq-list">
    ${DUVIDAS.map(
      ([pergunta, resposta], i) =>
        `<details class="faq-item"${i === 0 ? ' open' : ''}><summary>${pergunta}<span aria-hidden="true">+</span></summary><p>${resposta}</p></details>`,
    ).join('')}
  </div>`;

  return `${secao('modulos', 'Módulos do console', 'Cada módulo é uma folha: o que já está pronto e onde fica em src/.', modulos)}
    ${secao('reaproveitar', 'Como reaproveitar', 'Do clone ao primeiro ajuste.', passos)}
    ${secao('configuracao', 'Configuração', 'Tudo por variável de ambiente do Worker; nenhuma credencial no banco.', variaveis)}
    ${secao('pontos-de-partida', 'Pontos de partida', escHtml(planosConfig.aviso), pontos)}
    ${secao('limites', 'O que o Texlo não faz', 'Limites atuais, para você decidir o que construir.', limites)}
    ${secao('faq', 'Dúvidas', 'Cloud API, janela de 24h e extensão.', faq)}
  </main>

  <footer class="land-footer">
    <div class="land-inner land-footer-linha">
      <div><strong>Texlo</strong> · starter da WhatsApp Cloud API · Edson Cantuária · licença MIT</div>
      <nav aria-label="Rodapé">
        <a href="/inbox">Inbox</a>
        <a href="/conectar">Conectar</a>
        <a href="/estados">Estados</a>
        <a href="/entrar">Entrar</a>
      </nav>
    </div>
  </footer>`;
}
