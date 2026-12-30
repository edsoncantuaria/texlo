import { renderAppShell, type ContextoShell } from './layout';

export function renderConectarPage(ctx: ContextoShell): string {
  const { t } = ctx;
  const bodyHtml = `<main class="page-body">
    <div class="page-head">
      <div>
        <h1>${t('onb.titulo')}</h1>
        <p class="page-sub">${t('onb.sub')}</p>
      </div>
      <div class="page-actions">
        <span class="info-wrap">
          <button type="button" class="info-btn" aria-label="${t('onb.sobre')}" aria-expanded="false">i</button>
          <div class="info-pop">
            <strong>${t('onb.ambiente')}</strong>
            ${t('onb.ambiente_texto')}
            <button type="button" class="btn btn-sm info-pop-close">${t('comum.entendi')}</button>
          </div>
        </span>
        <a class="btn" href="/inbox">${t('onb.ir_inbox')}</a>
      </div>
    </div>

    <section class="onb-steps" id="onb-steps" aria-label="${t('onb.passos')}"></section>

    <section class="grid-2">
      <div class="card pilha" id="onb-painel"></div>

      <div class="card pilha">
        <h2 class="card-title">${t('onb.teste')}</h2>
        <p class="muted">${t('onb.teste_texto')}</p>
        <div class="field">
          <label for="onb-dest">${t('onb.destino')}</label>
          <input id="onb-dest" type="tel" class="mono" autocomplete="off" placeholder="+55 11 98765-4321">
        </div>
        <div class="field">
          <label for="onb-msg">${t('onb.mensagem')}</label>
          <input id="onb-msg" type="text" value="${t('onb.mensagem_padrao')}">
        </div>
        <button type="button" class="btn btn-primary" id="btn-testar-envio">${t('onb.enviar')}</button>
        <div id="onb-preview" class="previa" aria-live="polite"></div>
      </div>
    </section>
  </main>`;

  return renderAppShell(ctx, {
    titulo: t('nav.conectar'),
    paginaAtiva: 'conectar',
    bodyHtml,
    scripts: ['/js/conectar.js'],
  });
}
