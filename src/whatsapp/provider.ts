import type { AppDb } from '../db/client';
import { usuarios } from '../db/schema';
import { asc } from 'drizzle-orm';
import type { Env } from '../types';
import { lerCredenciaisMeta } from './credenciais';
import { MetaProvider, type WhatsAppProvider } from './meta-client';

export class NumeroDeOutraConta extends Error {
  constructor() {
    super('O número WhatsApp deste deploy pertence à primeira conta cadastrada.');
    this.name = 'NumeroDeOutraConta';
  }
}

/** A conta dona do número é a mais antiga: um deploy opera um único número da Meta. */
export async function contaDonaDoNumero(db: AppDb): Promise<string | null> {
  const rows = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .orderBy(asc(usuarios.criadoEm))
    .limit(1);
  return rows[0]?.id ?? null;
}

/** Provider real (Meta Cloud API) a partir das variáveis de ambiente. */
export async function obterProvider(
  env: Env,
  db: AppDb,
  usuarioId: string,
): Promise<WhatsAppProvider> {
  const cred = lerCredenciaisMeta(env);
  if ((await contaDonaDoNumero(db)) !== usuarioId) throw new NumeroDeOutraConta();
  return new MetaProvider(cred);
}
