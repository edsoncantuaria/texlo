import planosConfig from '../../config/planos.json';
import type { PlanoItem } from '../types';
import { escHtml } from './layout';

export function renderLandingSecoesInferiores(): string {
  const planos = planosConfig.planos as PlanoItem[];

  return `<!-- Seção escura (#1B2432) para quebrar o ritmo claro da landing (ajuste #7 Gemini Neon) -->
    <section class="land-section dark-band" id="nao-faz">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>O que o Visto não faz (por escolha)</h2>
          <p>Escopo honesto de starter oficial sobre a WhatsApp Cloud API — sem atalhos que derrubam número comercial.</p>
        </div>
        <div class="grid-3">
          <div class="card-soft">
            <h3 style="margin-bottom:6px">Sem API não oficial</h3>
            <p class="muted">Não usa scraping de WhatsApp Web nem sessão pirata de QR code que coloca o número em risco de banimento.</p>
          </div>
          <div class="card-soft">
            <h3 style="margin-bottom:6px">Sem disparo sem opt-in</h3>
            <p class="muted">Campanhas exigem lista com consentimento explícito registrado e template aprovado pela Meta.</p>
          </div>
          <div class="card-soft">
            <h3 style="margin-bottom:6px">Sem envio real em modo teste</h3>
            <p class="muted">Com <span class="mono">APP_ENV=test</span> todas as mensagens vão para o número simulado e o guard bloqueia produção.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="land-section alt" id="planos">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>Planos de referência (piloto)</h2>
          <p>${escHtml(planosConfig.aviso)}</p>
        </div>
        <div class="grid-3">
          ${planos
            .map(
              (
                p,
              ) => `<article class="card" style="display:flex;flex-direction:column;gap:12px${p.destaque ? ';border-color:var(--visto);border-width:2px' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-weight:600;${p.destaque ? 'color:var(--visto-escuro)' : 'color:var(--muted)'}">${escHtml(p.nome)}</span>
              ${p.badge ? `<span class="chip chip-aprovado">${escHtml(p.badge)}</span>` : ''}
            </div>
            <div class="kpi-val" style="font-size:1.45rem">${escHtml(p.precoLabel)}</div>
            <div class="muted" style="font-size:12px">${escHtml(p.periodo)}</div>
            <p class="muted" style="margin-bottom:8px">${escHtml(p.descricao)}</p>
            <a class="btn${p.destaque ? ' btn-primary' : ''}" style="width:100%;margin-top:auto" href="${escHtml(p.href)}">${escHtml(p.cta)}</a>
          </article>`,
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="land-section" id="faq">
      <div class="land-inner" data-rev>
        <div class="sec-head">
          <h2>Dúvidas frequentes</h2>
          <p>Respostas diretas sobre a Cloud API, janela de 24h e reaproveitamento.</p>
        </div>
        <div class="faq-list">
          <details class="faq-item" open>
            <summary>Por que existe a janela de 24 horas no inbox?<span>+</span></summary>
            <p>Na WhatsApp Cloud API, mensagens de texto livre só podem ser enviadas até 24 horas após a última mensagem do cliente. Depois disso, o envio exige um template aprovado pela Meta — por isso o Visto mostra o fio do tempo restante sob o nome do contato.</p>
          </details>
          <details class="faq-item">
            <summary>O modo teste envia mensagens para celulares reais?<span>+</span></summary>
            <p>Não. Em modo teste todas as mensagens vão para o número simulado <span class="mono">+55 (11) 90000-0000</span> com selo TESTE. Se alguém alternar para produção sem credenciais reais, o guard bloqueia a operação no servidor e na interface.</p>
          </details>
          <details class="faq-item">
            <summary>Como outros projetos reaproveitam o Visto?<span>+</span></summary>
            <p>O starter expõe o mesmo contrato de webhook assinado (HMAC-SHA256), cliente Meta com simulador e gestão de templates para ser plugado em bots de atendimento ou plataformas de integração.</p>
          </details>
        </div>
      </div>
    </section>
  </main>

  <footer class="land-footer">
    <div class="land-inner" style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      <div><strong>Visto</strong> · Starter WhatsApp Cloud API · Autor: Edson Cantuária · Licença MIT.</div>
      <div style="display:flex;gap:16px;flex-wrap:wrap">
        <a href="/inbox">Inbox</a>
        <a href="/conectar">Conectar</a>
        <a href="/estados">Estados</a>
        <a href="/entrar">Entrar</a>
        <a href="/404">Página 404</a>
      </div>
    </div>
  </footer>`;
}
