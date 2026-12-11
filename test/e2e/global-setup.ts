import { request } from '@playwright/test';
import { E2E } from '../support/ambiente';

/** Faz login com a conta criada pelo seed de teste e guarda a sessão para os specs. */
export default async function globalSetup(): Promise<void> {
  const ctx = await request.newContext({ baseURL: E2E.appUrl });
  const res = await ctx.post('/api/auth/login', { data: { email: E2E.email, senha: E2E.senha } });
  if (!res.ok()) throw new Error(`Login do seed de teste falhou: HTTP ${res.status()}`);
  await ctx.storageState({ path: 'test-results/sessao.json' });
  await ctx.dispose();
}
