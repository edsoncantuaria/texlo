import type { Chave, Tradutor } from '../i18n';

function modal(t: Tradutor, id: string, titulo: Chave, corpo: string, acoes: string): string {
  return `<div class="modal-scrim" id="${id}" role="dialog" aria-modal="true" aria-labelledby="${id}-t">
    <div class="modal">
      <div class="modal-head">
        <h2 id="${id}-t">${t(titulo)}</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-modal>${t('comum.fechar')}</button>
      </div>
      ${corpo}
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal>${t('comum.cancelar')}</button>
        ${acoes}
      </div>
    </div>
  </div>`;
}

export function renderModaisAutomacoes(t: Tradutor): string {
  const campo = (id: string, rotulo: Chave, controle: string): string =>
    `<div class="field"><label for="${id}">${t(rotulo)}</label>${controle}</div>`;
  const salvar = (id: string, rotulo: Chave): string =>
    `<button type="button" class="btn btn-primary" id="${id}">${t(rotulo)}</button>`;

  return (
    modal(
      t,
      'modal-aut',
      'aut.nova',
      campo(
        'aut-nome',
        'aut.nome',
        `<input id="aut-nome" type="text" placeholder="${t('aut.nome_ex')}">`,
      ) +
        campo(
          'aut-gatilho',
          'aut.palavras',
          `<input id="aut-gatilho" class="mono" type="text" placeholder="${t('aut.palavras_ex')}">`,
        ) +
        campo(
          'aut-resposta',
          'aut.auto',
          `<textarea id="aut-resposta" placeholder="${t('aut.auto_ph')}"></textarea>`,
        ),
      salvar('btn-salvar-aut', 'aut.salvar'),
    ) +
    modal(
      t,
      'modal-fora',
      'aut.fora',
      `<div class="grid-2">${campo('hora-ini', 'aut.inicio', '<input id="hora-ini" class="mono" type="time" value="17:00">')}${campo('hora-fim', 'aut.fim', '<input id="hora-fim" class="mono" type="time" value="23:30">')}</div>` +
        campo('fora-msg', 'aut.auto', '<textarea id="fora-msg"></textarea>'),
      `<button type="button" class="btn" id="btn-toggle-fora">${t('aut.desativar_aviso')}</button>${salvar('btn-salvar-fora', 'aut.salvar_aviso')}`,
    ) +
    modal(
      t,
      'modal-rr',
      'aut.nova_rapida',
      campo(
        'rr-atalho',
        'aut.atalho',
        `<input id="rr-atalho" class="mono" type="text" placeholder="${t('aut.atalho_ex')}">`,
      ) +
        campo(
          'rr-titulo',
          'aut.rr_titulo',
          `<input id="rr-titulo" type="text" placeholder="${t('aut.rr_titulo_ex')}">`,
        ) +
        campo(
          'rr-texto',
          'aut.rr_texto',
          `<textarea id="rr-texto" placeholder="${t('aut.rr_texto_ph')}"></textarea>`,
        ),
      salvar('btn-salvar-rr', 'aut.salvar_atalho'),
    )
  );
}
