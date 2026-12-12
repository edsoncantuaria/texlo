import type { Env } from '../types';

export type SmtpSeguranca = 'tls' | 'starttls' | 'none';

export interface SmtpConfig {
  host: string;
  port: number;
  seguranca: SmtpSeguranca;
  user: string;
  pass: string;
  from: string;
}

export interface EmailMensagem {
  to: string;
  subject: string;
  text: string;
}

export interface SocketSmtp {
  readonly readable: ReadableStream<Uint8Array>;
  readonly writable: WritableStream<Uint8Array>;
  startTls(): SocketSmtp;
  close(): Promise<void>;
}

export type AbrirSocket = (host: string, port: number, seguranca: SmtpSeguranca) => SocketSmtp;

export class SmtpNaoConfigurado extends Error {
  readonly faltando: string[];

  constructor(faltando: string[]) {
    super(`SMTP não configurado: defina ${faltando.join(', ')}.`);
    this.name = 'SmtpNaoConfigurado';
    this.faltando = faltando;
  }
}

export class SmtpFalhou extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'SmtpFalhou';
  }
}

type EnvSmtp = Pick<
  Env,
  'SMTP_HOST' | 'SMTP_PORT' | 'SMTP_SECURE' | 'SMTP_USER' | 'SMTP_PASS' | 'SMTP_FROM'
>;

export function lerConfigSmtp(env: EnvSmtp): SmtpConfig {
  const host = (env.SMTP_HOST ?? '').trim();
  const portaTxt = (env.SMTP_PORT ?? '').trim();
  const from = (env.SMTP_FROM ?? '').trim();
  const user = (env.SMTP_USER ?? '').trim();
  const pass = env.SMTP_PASS ?? '';
  const faltando: string[] = [];
  if (!host) faltando.push('SMTP_HOST');
  if (!portaTxt) faltando.push('SMTP_PORT');
  if (!from) faltando.push('SMTP_FROM');
  if (user && !pass) faltando.push('SMTP_PASS');
  if (!user && pass) faltando.push('SMTP_USER');
  const port = Number(portaTxt);
  if (portaTxt && (!Number.isInteger(port) || port < 1 || port > 65535)) {
    faltando.push('SMTP_PORT (número entre 1 e 65535)');
  }
  if (faltando.length > 0) throw new SmtpNaoConfigurado(faltando);
  const explicito = (env.SMTP_SECURE ?? '').trim().toLowerCase();
  const seguranca: SmtpSeguranca =
    explicito === 'tls' || explicito === 'starttls' || explicito === 'none'
      ? explicito
      : port === 465
        ? 'tls'
        : 'starttls';
  return { host, port, seguranca, user, pass, from };
}

function limparCabecalho(valor: string): string {
  return valor.replace(/[\r\n]+/g, ' ').trim();
}

function base64Utf8(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function enderecoPuro(from: string): string {
  const m = from.match(/<([^>]+)>/);
  return (m?.[1] ?? from).trim();
}

export function montarMensagemMime(cfg: SmtpConfig, msg: EmailMensagem): string {
  const remetente = enderecoPuro(cfg.from);
  const dominio = remetente.split('@')[1] ?? 'localhost';
  const corpo = (base64Utf8(msg.text).match(/.{1,76}/g) ?? []).join('\r\n');
  return [
    `From: ${limparCabecalho(cfg.from)}`,
    `To: ${limparCabecalho(msg.to)}`,
    `Subject: =?UTF-8?B?${base64Utf8(limparCabecalho(msg.subject))}?=`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${dominio}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    corpo,
  ].join('\r\n');
}

class Sessao {
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private buffer = '';
  private readonly dec = new TextDecoder();
  private readonly enc = new TextEncoder();

  constructor(socket: SocketSmtp) {
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
  }

  trocar(socket: SocketSmtp): void {
    this.reader.releaseLock();
    this.writer.releaseLock();
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
    this.buffer = '';
  }

  async ler(): Promise<{ codigo: number; linhas: string[] }> {
    const linhas: string[] = [];
    for (;;) {
      const fim = this.buffer.indexOf('\r\n');
      if (fim === -1) {
        const { value, done } = await this.reader.read();
        if (done) throw new SmtpFalhou('Conexão SMTP encerrada pelo servidor.');
        this.buffer += this.dec.decode(value, { stream: true });
        continue;
      }
      const linha = this.buffer.slice(0, fim);
      this.buffer = this.buffer.slice(fim + 2);
      linhas.push(linha);
      if (/^\d{3}( |$)/.test(linha)) return { codigo: Number(linha.slice(0, 3)), linhas };
    }
  }

  async enviar(texto: string): Promise<void> {
    await this.writer.write(this.enc.encode(texto));
  }

  async comando(cmd: string, esperados: number[]): Promise<string[]> {
    await this.enviar(`${cmd}\r\n`);
    return this.esperar(esperados, cmd.split(' ')[0] ?? cmd);
  }

  async esperar(esperados: number[], contexto: string): Promise<string[]> {
    const r = await this.ler();
    if (!esperados.includes(r.codigo)) {
      throw new SmtpFalhou(`SMTP recusou ${contexto}: ${r.linhas.join(' ')}`);
    }
    return r.linhas;
  }
}

const TEMPO_LIMITE_MS = 15_000;

async function dialogo(cfg: SmtpConfig, msg: EmailMensagem, abrir: AbrirSocket): Promise<void> {
  let socket = abrir(cfg.host, cfg.port, cfg.seguranca);
  const sessao = new Sessao(socket);
  try {
    await sessao.esperar([220], 'a saudação');
    const ehlo = 'EHLO texlo.local';
    await sessao.comando(ehlo, [250]);
    if (cfg.seguranca === 'starttls') {
      await sessao.comando('STARTTLS', [220]);
      socket = socket.startTls();
      sessao.trocar(socket);
      await sessao.comando(ehlo, [250]);
    }
    if (cfg.user) {
      await sessao.comando('AUTH LOGIN', [334]);
      await sessao.comando(base64Utf8(cfg.user), [334]);
      await sessao.comando(base64Utf8(cfg.pass), [235]);
    }
    await sessao.comando(`MAIL FROM:<${enderecoPuro(cfg.from)}>`, [250]);
    await sessao.comando(`RCPT TO:<${limparCabecalho(msg.to)}>`, [250, 251]);
    await sessao.comando('DATA', [354]);
    const dados = montarMensagemMime(cfg, msg).replace(/^\./gm, '..');
    await sessao.enviar(`${dados}\r\n.\r\n`);
    await sessao.esperar([250], 'a mensagem');
    await sessao.comando('QUIT', [221]).catch(() => []);
  } finally {
    await socket.close().catch(() => undefined);
  }
}

export async function enviarEmail(
  cfg: SmtpConfig,
  msg: EmailMensagem,
  abrir: AbrirSocket,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeita) => {
    timer = setTimeout(
      () => rejeita(new SmtpFalhou('Tempo esgotado ao falar com o servidor SMTP.')),
      TEMPO_LIMITE_MS,
    );
  });
  try {
    await Promise.race([dialogo(cfg, msg, abrir), limite]);
  } finally {
    clearTimeout(timer);
  }
}
