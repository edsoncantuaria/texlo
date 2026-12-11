import type { EmailMensagem } from './smtp';

export function montarEmailRecuperacao(opts: {
  destino: string;
  nome: string;
  link: string;
  validadeMinutos: number;
}): EmailMensagem {
  return {
    to: opts.destino,
    subject: 'Redefinição de senha — Visto',
    text: [
      `Olá, ${opts.nome}.`,
      '',
      'Recebemos um pedido para redefinir a senha da sua conta no Visto.',
      `Use o link abaixo (válido por ${opts.validadeMinutos} minutos e de uso único):`,
      '',
      opts.link,
      '',
      'Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.',
    ].join('\n'),
  };
}
