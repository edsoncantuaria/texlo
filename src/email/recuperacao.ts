import type { Tradutor } from '../i18n';
import type { EmailMensagem } from './smtp';

export function montarEmailRecuperacao(
  t: Tradutor,
  opts: { destino: string; nome: string; link: string; validadeMinutos: number },
): EmailMensagem {
  return {
    to: opts.destino,
    subject: t('email.assunto'),
    text: [
      t('email.ola', { nome: opts.nome }),
      '',
      t('email.pedido'),
      t('email.link', { min: opts.validadeMinutos }),
      '',
      opts.link,
      '',
      t('email.ignore'),
    ].join('\n'),
  };
}
