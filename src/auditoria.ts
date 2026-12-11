import { createId } from './auth';
import type { AppDb } from './db/client';
import { eventos } from './db/schema';

export async function registrarAuditoria(
  db: AppDb,
  usuarioId: string,
  tipo: string,
  descricao: string,
  payload: Record<string, unknown> = {},
): Promise<void> {
  await db.insert(eventos).values({
    id: createId('aud'),
    usuarioId,
    tipo,
    descricao,
    payloadJson: JSON.stringify(payload),
    criadoEm: new Date().toISOString(),
  });
}
