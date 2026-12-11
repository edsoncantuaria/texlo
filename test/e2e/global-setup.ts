import { request } from '@playwright/test';
import { E2E } from '../support/ambiente';

/** Faz login com a conta criada pelo seed de teste e guarda a sessão para os specs. */
export default async function globalSetup(): Promise<void> {
  const ctx = await request.newContext({ baseURL: E2E.appUrl });
  const res = await ctx.post('/api/auth/login', { data: { email: E2E.email, senha: E2E.senha } });
  if (!res.ok()) throw new Error(`Login do seed de teste falhou: HTTP ${res.status()}`);

  // Leituras para pagar o arranque a frio do workerd/D1 antes do primeiro spec,
  // para que nenhum teste comece com o custo de inicialização do servidor.
  for (const rota of ['/api/auth/me', '/api/conectar', '/api/webhooks']) {
    const aquece = await ctx.get(rota);
    if (!aquece.ok()) throw new Error(`Aquecimento de ${rota} falhou: HTTP ${aquece.status()}`);
  }

  await ctx.storageState({ path: 'test-results/sessao.json' });
  await ctx.dispose();
}
