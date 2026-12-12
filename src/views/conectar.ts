import type { ConfiguracaoMeta, UsuarioContext } from '../types';
import { renderAppShell } from './layout';

export function renderConectarPage(opts: {
  usuario: UsuarioContext;
  config: ConfiguracaoMeta;
  abertasCount: number;
}): string {
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>Conectar número WhatsApp Business</h1>
        <p class="page-sub">Quatro passos objetivos para ligar seu número na WhatsApp Cloud API da Meta.</p>
      </div>
      <div class="page-actions">
        <span class="info-wrap">
          <button type="button" class="info-btn" aria-label="Sobre o onboarding" aria-expanded="false">i</button>
          <div class="info-pop">
            <strong>Credenciais por ambiente</strong>
            App ID, segredo do app, token, ID do número e token de verificação do webhook ficam em variáveis de ambiente do Worker, nunca no banco. Cada passo mostra o que falta.
            <button type="button" class="btn btn-sm info-pop-close">Entendi</button>
          </div>
        </span>
        <a class="btn" href="/inbox">Ir para o inbox</a>
      </div>
    </div>

    <section class="onb-steps" id="onb-steps" aria-label="Passos da conexão"></section>

    <section class="grid-2">
      <div class="card" id="onb-painel" style="display:flex;flex-direction:column"></div>

      <div class="card" style="display:flex;flex-direction:column">
        <div class="card-head">
          <h2 class="card-title">Teste de envio</h2>
        </div>
        <p class="muted" style="margin-bottom:16px">Envie uma mensagem de verificação para um número seu, com DDI e DDD.</p>
        <div class="field" style="margin-bottom:12px">
          <label for="onb-dest">Número de destino</label>
          <input id="onb-dest" type="tel" class="mono" autocomplete="off" placeholder="+55 11 98765-4321">
        </div>
        <div class="field" style="margin-bottom:12px">
          <label for="onb-msg">Mensagem de teste</label>
          <input id="onb-msg" type="text" value="Olá! Conexão Texlo verificada com sucesso.">
        </div>
        <button type="button" class="btn btn-primary" id="btn-testar-envio" style="align-self:flex-start">Enviar mensagem de teste</button>
        <div id="onb-preview" style="margin-top:18px;padding:14px;border-radius:12px;background:var(--folha-2);border:1px solid var(--linha);min-height:92px;display:flex;flex-direction:column;justify-content:center;gap:8px">
          <span class="muted" style="font-size:13px">Nenhuma mensagem enviada nesta sessão.</span>
        </div>
      </div>
    </section>
  </main>`;

  return renderAppShell({
    titulo: 'Conectar número',
    paginaAtiva: 'conectar',
    usuario: opts.usuario,
    config: opts.config,
    abertasCount: opts.abertasCount,
    bodyHtml,
    scriptSrc: '/js/conectar.js',
  });
}
