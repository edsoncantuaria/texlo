import { connect } from 'cloudflare:sockets';
import type { AbrirSocket } from './smtp';

/** Abre a conexão TCP real do Workers; o SMTP usa TLS implícito, STARTTLS ou texto puro. */
export const abrirSocketWorkers: AbrirSocket = (host, port, seguranca) =>
  connect(
    { hostname: host, port },
    {
      secureTransport: seguranca === 'tls' ? 'on' : seguranca === 'starttls' ? 'starttls' : 'off',
      allowHalfOpen: false,
    },
  );
