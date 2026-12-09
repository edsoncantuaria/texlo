import { createId } from '../auth';
import type { AppDb } from '../db/client';
import { eventos } from '../db/schema';
import type { Env } from '../types';

export interface GuardResult {
  allowed: boolean;
  code?: string;
  message?: string;
}

/**
 * Guard rígido do Visto:
 * - Exige APP_ENV=test explícito (qualquer outro valor ou ausência bloqueia).
 * - Recusa operação se WHATSAPP_MODE=production ou modoAmbiente=producao.
 * - Zero envio real neste ambiente sandbox/teste.
 */
export function avaliarGuardAmbiente(
  env: Pick<Env, 'APP_ENV' | 'WHATSAPP_MODE'>,
  modoAmbiente: 'teste' | 'producao' = 'teste',
): GuardResult {
  const appEnv = (env.APP_ENV ?? '').trim().toLowerCase();
  const waMode = (env.WHATSAPP_MODE ?? 'test').trim().toLowerCase();

  if (appEnv !== 'test') {
    return {
      allowed: false,
      code: 'VISTO-GUARD-ENV',
      message:
        'Operação bloqueada: APP_ENV precisa estar explicitamente em "test". Nenhum envio real é permitido.',
    };
  }
  if (waMode === 'production' || modoAmbiente === 'producao') {
    return {
      allowed: false,
      code: 'VISTO-GUARD-PROD',
      message:
        'Envio bloqueado em modo produção sem credenciais reais da Meta. Volte ao modo teste para simular com +55 (11) 90000-0000.',
    };
  }
  return { allowed: true };
}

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

export async function exigirModoTesteOuRegistrar(
  db: AppDb,
  env: Pick<Env, 'APP_ENV' | 'WHATSAPP_MODE'>,
  usuarioId: string,
  operacao: string,
  modoAmbiente: 'teste' | 'producao' = 'teste',
): Promise<GuardResult> {
  const res = avaliarGuardAmbiente(env, modoAmbiente);
  if (!res.allowed) {
    await registrarAuditoria(db, usuarioId, 'guard.bloqueado', `Bloqueio em ${operacao}`, {
      code: res.code,
      appEnv: env.APP_ENV ?? 'unset',
      modoAmbiente,
    });
  }
  return res;
}
