import type { EmailMensagem } from './smtp';

export function montarEmailRecuperacao(opts: {
  destino: string;
  nome: string;
  link: string;
  validadeMinutos: number;
}): EmailMensagem {
  return {
    to: opts.destino,
    subject: 'Redefinição de senha — Texlo',
    text: [
      `Olá, ${opts.nome}.`,
      '',
      'Foi registrado um pedido de redefinição de senha para a sua conta no Texlo.',
      `Use o link abaixo (válido por ${opts.validadeMinutos} minutos e de uso único):`,
      '',
      opts.link,
      '',
      'Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.',
    ].join('\n'),
  };
}
