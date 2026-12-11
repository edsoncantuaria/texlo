/** Substitui `cloudflare:sockets` no Vitest (Node). Os testes de integração não abrem rede. */
export function connect(): never {
  throw new Error('cloudflare:sockets indisponível nos testes em Node.');
}
