import { describe, expect, it } from 'vitest';
import {
  enviarEmail,
  lerConfigSmtp,
  montarMensagemMime,
  SmtpFalhou,
  SmtpNaoConfigurado,
  type SocketSmtp,
} from '../../src/email/smtp';

const ENV = {
  SMTP_HOST: 'smtp.dominio.test',
  SMTP_PORT: '587',
  SMTP_USER: 'u',
  SMTP_PASS: 'p',
  SMTP_FROM: 'Texlo <nao-responda@dominio.test>',
};

/** Servidor SMTP de mentira em memória: responde cada comando com o código roteirizado. */
function servidor(respostas: Record<string, string> = {}) {
  const comandos: string[] = [];
  let tls = 0;
  let emDados = false;
  const criar = (saudar: boolean): SocketSmtp => {
    let saida!: ReadableStreamDefaultController<Uint8Array>;
    const responder = (txt: string) => saida.enqueue(new TextEncoder().encode(`${txt}\r\n`));
    const readable = new ReadableStream<Uint8Array>({
      start(c) {
        saida = c;
        if (saudar) responder('220 ok');
      },
    });
    const writable = new WritableStream<Uint8Array>({
      write(chunk) {
        const texto = new TextDecoder().decode(chunk);
        comandos.push(texto.trimEnd());
        if (emDados) {
          emDados = false;
          return responder('250 aceito');
        }
        const verbo = texto.split(/[ \r]/)[0] ?? '';
        if (respostas[verbo]) return responder(respostas[verbo]);
        if (verbo === 'EHLO') return responder('250-fake\r\n250 AUTH LOGIN');
        if (verbo === 'STARTTLS') return responder('220 pronto');
        if (verbo === 'AUTH') return responder('334 user');
        if (verbo === 'DATA') {
          emDados = true;
          return responder('354 envie');
        }
        if (verbo === 'QUIT') return responder('221 tchau');
        if (verbo === btoa('u')) return responder('334 pass');
        if (verbo === btoa('p')) return responder('235 ok');
        return responder('250 ok');
      },
    });
    return {
      readable,
      writable,
      startTls: () => {
        tls += 1;
        return criar(false);
      },
      close: async () => undefined,
    };
  };
  return { comandos, abrir: () => criar(true), tls: () => tls };
}

const MSG = { to: 'ana@cliente.test', subject: 'Redefinição', text: 'link' };

describe('SMTP', () => {
  it('exige host, porta e remetente; usuário e senha andam juntos', () => {
    expect(() => lerConfigSmtp({})).toThrow(SmtpNaoConfigurado);
    expect(() => lerConfigSmtp({ ...ENV, SMTP_PASS: '' })).toThrow('SMTP_PASS');
    expect(() => lerConfigSmtp({ ...ENV, SMTP_PORT: 'abc' })).toThrow('SMTP_PORT');
    expect(lerConfigSmtp(ENV).seguranca).toBe('starttls');
    expect(lerConfigSmtp({ ...ENV, SMTP_PORT: '465' }).seguranca).toBe('tls');
  });

  it('faz STARTTLS, autentica e entrega a mensagem', async () => {
    const s = servidor();
    await enviarEmail(lerConfigSmtp(ENV), MSG, s.abrir);
    expect(s.tls()).toBe(1);
    expect(s.comandos).toContain('AUTH LOGIN');
    expect(s.comandos).toContain('MAIL FROM:<nao-responda@dominio.test>');
    expect(s.comandos).toContain('RCPT TO:<ana@cliente.test>');
    expect(s.comandos.join('\n')).toContain(btoa('link'));
  });

  it('falha de forma explícita quando o servidor recusa o destinatário', async () => {
    const s = servidor({ RCPT: '550 caixa indisponível' });
    await expect(enviarEmail(lerConfigSmtp(ENV), MSG, s.abrir)).rejects.toThrow(SmtpFalhou);
  });

  it('não deixa quebra de linha injetar cabeçalhos', () => {
    const mime = montarMensagemMime(lerConfigSmtp(ENV), {
      ...MSG,
      to: 'ana@cliente.test\r\nBcc: x@y.test',
    });
    expect(mime).not.toMatch(/^Bcc:/m);
  });
});
