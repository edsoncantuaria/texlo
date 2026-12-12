import { eq } from 'drizzle-orm';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppDb } from './db/client';
import { configuracoes, rateLimits, sessoes, usuarios } from './db/schema';
import type { ConfiguracaoMeta, Env, PassoStatus, UsuarioContext } from './types';
import { mascarar, variaveisMetaAusentes } from './whatsapp/credenciais';

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;
export const SESSION_COOKIE = 'texlo_session';

export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function createId(prefix: string): string {
  return `${prefix}_${randomHex(8)}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function hashPassword(password: string, existingSaltHex?: string): Promise<string> {
  const saltHex = existingSaltHex ?? randomHex(SALT_BYTES);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    HASH_BYTES * 8,
  );
  const hashHex = Array.from(new Uint8Array(derived), (b) => b.toString(16).padStart(2, '0')).join(
    '',
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10_000 || !saltHex || !expectedHex) {
    return false;
  }
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations, hash: 'SHA-256' },
    keyMaterial,
    HASH_BYTES * 8,
  );
  const actualHex = Array.from(new Uint8Array(derived), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
  return timingSafeEqual(actualHex, expectedHex);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function gerarIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'VS';
  const a = partes[0]?.[0] ?? 'V';
  const b = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? '') : (partes[0]?.[1] ?? '');
  return (a + b).toUpperCase();
}

export async function createSession(
  c: Context<{ Bindings: Env }>,
  db: AppDb,
  usuarioId: string,
): Promise<void> {
  const token = randomHex(24);
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expira = new Date(now.getTime() + 7 * 86_400_000);
  await db.insert(sessoes).values({
    id: createId('ses'),
    usuarioId,
    tokenHash,
    expiraEm: expira.toISOString(),
    criadoEm: now.toISOString(),
  });
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 86_400,
    secure: (c.env.APP_URL ?? '').startsWith('https://'),
  });
}

export async function destroySession(c: Context<{ Bindings: Env }>, db: AppDb): Promise<void> {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await db.delete(sessoes).where(eq(sessoes.tokenHash, tokenHash));
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function resolveUsuario(
  c: Context<{ Bindings: Env }>,
  db: AppDb,
): Promise<UsuarioContext | null> {
  const token = getCookie(c, SESSION_COOKIE);
  let usuarioId: string | null = null;
  let authenticated = false;

  if (token) {
    const tokenHash = await sha256Hex(token);
    const sesRows = await db
      .select()
      .from(sessoes)
      .where(eq(sessoes.tokenHash, tokenHash))
      .limit(1);
    const ses = sesRows[0];
    if (ses && new Date(ses.expiraEm).getTime() > Date.now()) {
      usuarioId = ses.usuarioId;
      authenticated = true;
    }
  }

  if (!authenticated || !usuarioId) return null;
  const rows = await db.select().from(usuarios).where(eq(usuarios.id, usuarioId)).limit(1);
  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    cargo: row.cargo,
    iniciais: row.iniciais,
    empresaNome: row.empresaNome,
    empresaDesde: row.empresaDesde,
    planoNome: row.planoNome,
    authenticated: true,
  };
}

export async function loadConfiguracao(
  db: AppDb,
  usuarioId: string,
  env: Env,
): Promise<ConfiguracaoMeta> {
  let r = (
    await db.select().from(configuracoes).where(eq(configuracoes.usuarioId, usuarioId)).limit(1)
  )[0];
  if (!r) {
    await db
      .insert(configuracoes)
      .values({ id: createId('cfg'), usuarioId, atualizadoEm: new Date().toISOString() });
    r = (
      await db.select().from(configuracoes).where(eq(configuracoes.usuarioId, usuarioId)).limit(1)
    )[0];
  }
  if (!r) throw new Error('Falha ao carregar a configuração da conta.');
  const ausentes = variaveisMetaAusentes(env);
  const passosStatus = calcularPassos(env, r.verificado === 1, ausentes);
  const passoAtual = Number(Object.entries(passosStatus).find(([, s]) => s === 'atual')?.[0] ?? 4);
  return {
    id: r.id,
    usuarioId: r.usuarioId,
    appId: (env.META_APP_ID ?? '').trim(),
    phoneNumberId: (env.META_PHONE_NUMBER_ID ?? '').trim(),
    numeroConectado: r.numeroConectado,
    nomeExibicao: r.nomeExibicao,
    verificado: r.verificado === 1,
    tokenMascarado: mascarar(env.META_ACCESS_TOKEN),
    webhookUrl: `${(env.APP_URL ?? '').replace(/\/$/, '')}/webhooks/whatsapp`,
    webhookSegredoMascarado: mascarar(env.META_APP_SECRET),
    variaveisAusentes: ausentes,
    passoAtual,
    passosStatus,
    foraHorarioAtivo: r.foraHorarioAtivo === 1,
    foraHorarioInicio: r.foraHorarioInicio,
    foraHorarioFim: r.foraHorarioFim,
    foraHorarioMsg: r.foraHorarioMsg,
  };
}

function calcularPassos(
  env: Env,
  numeroVerificado: boolean,
  ausentes: string[],
): Record<string, PassoStatus> {
  const feitos = [
    !ausentes.includes('META_APP_ID') && !ausentes.includes('META_APP_SECRET'),
    !ausentes.includes('META_ACCESS_TOKEN'),
    !ausentes.includes('META_PHONE_NUMBER_ID') && numeroVerificado,
    !ausentes.includes('META_WEBHOOK_VERIFY_TOKEN') && Boolean((env.APP_URL ?? '').trim()),
  ];
  let atualMarcado = false;
  const out: Record<string, PassoStatus> = {};
  feitos.forEach((feito, i) => {
    if (feito) out[String(i + 1)] = 'feito';
    else if (!atualMarcado) {
      out[String(i + 1)] = 'atual';
      atualMarcado = true;
    } else out[String(i + 1)] = 'bloqueado';
  });
  return out;
}

export async function checkRateLimit(
  db: AppDb,
  key: string,
  maxRequests: number,
  windowMs: number,
): Promise<boolean> {
  const now = Date.now();
  const rows = await db.select().from(rateLimits).where(eq(rateLimits.chave, key)).limit(1);
  const cur = rows[0];
  if (!cur || cur.janelaExpiraEm < now) {
    await db
      .insert(rateLimits)
      .values({ chave: key, contagem: 1, janelaExpiraEm: now + windowMs })
      .onConflictDoUpdate({
        target: rateLimits.chave,
        set: { contagem: 1, janelaExpiraEm: now + windowMs },
      });
    return true;
  }
  if (cur.contagem >= maxRequests) return false;
  await db
    .update(rateLimits)
    .set({ contagem: cur.contagem + 1 })
    .where(eq(rateLimits.chave, key));
  return true;
}
