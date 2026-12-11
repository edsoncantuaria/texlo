// Dublês usados SOMENTE nos testes e2e: Graph API da Meta e servidor SMTP.
// O Worker real é configurado por variáveis de ambiente para falar com eles.
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';

const GRAPH_PORT = Number(process.env.FAKE_GRAPH_PORT ?? 18790);
const SMTP_PORT = Number(process.env.FAKE_SMTP_PORT ?? 18791);
const TOKEN = process.env.FAKE_META_TOKEN ?? '';
const DESTINO_RECUSADO = '5500000000000';

const estado = { graph: [], mails: [], contador: 0 };

// Sondas de porta desta máquina falam HTTP nas portas dos dublês e fecham a
// conexão sem ler a resposta. Sem tratamento de erro, um EPIPE em qualquer
// socket derruba este processo (Graph e SMTP juntos) e envenena o resto da
// suíte com ECONNREFUSED. O dublê precisa sobreviver a cliente qualquer.
process.on('uncaughtException', (erro) => {
  process.stderr.write(`[servicos-falsos] erro não fatal: ${erro?.message ?? erro}\n`);
});
process.on('unhandledRejection', (erro) => {
  process.stderr.write(`[servicos-falsos] rejeição não fatal: ${erro instanceof Error ? erro.message : erro}\n`);
});

function responder(res, status, corpo) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(corpo));
}

async function lerCorpo(req) {
  const partes = [];
  for await (const p of req) partes.push(p);
  return Buffer.concat(partes).toString('utf8');
}

const graph = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/__estado') return responder(res, 200, estado);
  if (url.pathname === '/__reset') {
    estado.graph = [];
    estado.mails = [];
    return responder(res, 200, { ok: true });
  }
  let corpo = null;
  try {
    const corpoTxt = await lerCorpo(req);
    corpo = corpoTxt ? JSON.parse(corpoTxt) : null;
  } catch {
    // Corpo abortado pelo cliente ou JSON inválido: responde e segue servindo.
    return responder(res, 400, { error: { message: 'Requisição inválida', code: 100 } });
  }
  estado.graph.push({
    metodo: req.method,
    caminho: url.pathname + url.search,
    autorizado: req.headers.authorization === `Bearer ${TOKEN}`,
    corpo,
  });
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    return responder(res, 401, { error: { message: 'Token inválido', code: 190 } });
  }
  if (url.pathname.endsWith('/messages')) {
    if (corpo?.to === DESTINO_RECUSADO) {
      return responder(res, 400, { error: { message: 'Número de destino inválido', code: 131030 } });
    }
    estado.contador += 1;
    return responder(res, 200, { messages: [{ id: `wamid.FAKE${estado.contador}` }] });
  }
  if (url.pathname.endsWith('/message_templates')) {
    if (req.method === 'GET') {
      return responder(res, 200, {
        data: [{ name: 'boas_vindas_e2e', language: 'pt_BR', status: 'APPROVED' }],
      });
    }
    return responder(res, 200, { id: '1', status: 'PENDING' });
  }
  return responder(res, 200, { display_phone_number: '+55 11 4000-0000', verified_name: 'Loja Teste' });
});

function atenderSmtp(socket) {
  socket.on('error', () => socket.destroy());
  let emDados = false;
  let dados = '';
  let destinatario = '';
  let buffer = '';
  const enviar = (txt) => {
    if (!socket.destroyed) socket.write(`${txt}\r\n`);
  };
  enviar('220 fake.smtp ESMTP');
  socket.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    for (;;) {
      if (emDados) {
        const fim = buffer.indexOf('\r\n.\r\n');
        if (fim === -1) return;
        dados = buffer.slice(0, fim);
        buffer = buffer.slice(fim + 5);
        emDados = false;
        estado.mails.push({ para: destinatario, bruto: dados });
        enviar('250 ok');
        continue;
      }
      const linhaFim = buffer.indexOf('\r\n');
      if (linhaFim === -1) return;
      const linha = buffer.slice(0, linhaFim);
      buffer = buffer.slice(linhaFim + 2);
      const cmd = linha.toUpperCase();
      if (cmd.startsWith('EHLO')) enviar('250 fake.smtp');
      else if (cmd.startsWith('MAIL FROM')) enviar('250 ok');
      else if (cmd.startsWith('RCPT TO')) {
        destinatario = linha.slice(linha.indexOf('<') + 1, linha.indexOf('>'));
        if (destinatario.startsWith('recusa@')) enviar('550 mailbox indisponível');
        else enviar('250 ok');
      } else if (cmd === 'DATA') {
        emDados = true;
        enviar('354 envie');
      } else if (cmd === 'QUIT') {
        enviar('221 tchau');
        socket.end();
      } else enviar('502 comando não suportado');
    }
  });
}

graph.listen(GRAPH_PORT, '127.0.0.1');
createTcp(atenderSmtp).listen(SMTP_PORT, '127.0.0.1');
process.stdout.write(`serviços falsos: graph :${GRAPH_PORT}, smtp :${SMTP_PORT}\n`);
