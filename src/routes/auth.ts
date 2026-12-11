import { and, count, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import {
  checkRateLimit,
  createId,
  createSession,
  destroySession,
  gerarIniciais,
  hashPassword,
  isValidEmail,
  randomHex,
  resolveUsuario,
  sha256Hex,
  verifyPassword,
} from '../auth';
import { createDb } from '../db/client';
import { configuracoes, sessoes, tokensReset, usuarios } from '../db/schema';
import { montarEmailRecuperacao } from '../email/recuperacao';
import { enviarEmail, lerConfigSmtp, SmtpNaoConfigurado } from '../email/smtp';
import { abrirSocketWorkers } from '../email/sockets';
import type { Env } from '../types';
import { registrarAuditoria } from '../auditoria';

const RESET_VALIDADE_MIN = 30;

export const authRoutes = new Hono<{ Bindings: Env }>();

authRoutes.get('/api/auth/me', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Usuário não encontrado.' }, 404);
  return c.json({ ok: true, usuario: user });
});

authRoutes.post('/api/auth/cadastro', async (c) => {
  const db = createDb(c.env.DB);
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const permitido = await checkRateLimit(db, `cad:${ip}`, 10, 60_000);
  if (!permitido) return c.json({ ok: false, erro: 'Muitas tentativas. Aguarde 1 minuto.' }, 429);

  const totalContas = (await db.select({ n: count() }).from(usuarios))[0]?.n ?? 0;
  if (totalContas > 0 && c.env.ALLOW_SIGNUP !== 'true') {
    return c.json(
      { ok: false, erro: 'Novos cadastros estão desativados neste ambiente. Peça um convite.' },
      403,
    );
  }

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const nome = (body.nome ?? '').trim();
  const empresa = (body.empresa ?? '').trim() || 'Minha Empresa';
  const email = (body.email ?? '').trim().toLowerCase();
  const senha = body.senha ?? '';

  if (nome.length < 2) return c.json({ ok: false, erro: 'Informe seu nome completo.' }, 400);
  if (!isValidEmail(email)) return c.json({ ok: false, erro: 'Informe um e-mail válido.' }, 400);
  if (senha.length < 6) {
    return c.json({ ok: false, erro: 'A senha precisa ter pelo menos 6 caracteres.' }, 400);
  }

  const existente = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  if (existente[0]) {
    return c.json({ ok: false, erro: 'Este e-mail já possui uma conta cadastrada.' }, 409);
  }

  const id = createId('usr');
  const nowIso = new Date().toISOString();
  const senhaHash = await hashPassword(senha);
  await db.insert(usuarios).values({
    id,
    nome,
    email,
    senhaHash,
    cargo: 'Administradora',
    iniciais: gerarIniciais(nome),
    empresaNome: empresa,
    empresaDesde: new Date().toLocaleDateString('pt-BR'),
    planoNome: 'Essencial',
    criadoEm: nowIso,
  });
  await db
    .insert(configuracoes)
    .values({ id: createId('cfg'), usuarioId: id, atualizadoEm: nowIso });
  await createSession(c, db, id);
  await registrarAuditoria(db, id, 'auth.cadastro', `Conta criada para ${email}`);
  return c.json({ ok: true, id }, 201);
});

authRoutes.post('/api/auth/login', async (c) => {
  const db = createDb(c.env.DB);
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const permitido = await checkRateLimit(db, `login:${ip}`, 15, 60_000);
  if (!permitido) return c.json({ ok: false, erro: 'Muitas tentativas. Aguarde 1 minuto.' }, 429);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const email = (body.email ?? '').trim().toLowerCase();
  const senha = body.senha ?? '';
  if (!isValidEmail(email) || !senha) {
    return c.json({ ok: false, erro: 'Informe e-mail e senha.' }, 400);
  }

  const rows = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  const user = rows[0];
  if (!user || !(await verifyPassword(senha, user.senhaHash))) {
    return c.json({ ok: false, erro: 'E-mail ou senha incorretos.' }, 401);
  }

  await createSession(c, db, user.id);
  await registrarAuditoria(db, user.id, 'auth.login', `Login realizado por ${email}`);
  return c.json({ ok: true, id: user.id });
});

authRoutes.post('/api/auth/logout', async (c) => {
  const db = createDb(c.env.DB);
  await destroySession(c, db);
  return c.json({ ok: true });
});

authRoutes.post('/api/auth/recuperar', async (c) => {
  const db = createDb(c.env.DB);
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const permitido = await checkRateLimit(db, `rec:${ip}`, 8, 60_000);
  if (!permitido) return c.json({ ok: false, erro: 'Aguarde antes de solicitar novamente.' }, 429);

  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const email = (body.email ?? '').trim().toLowerCase();
  if (!isValidEmail(email)) return c.json({ ok: false, erro: 'Informe um e-mail válido.' }, 400);

  const appUrl = (c.env.APP_URL ?? '').trim().replace(/\/$/, '');
  let smtp;
  try {
    if (!appUrl) throw new SmtpNaoConfigurado(['APP_URL']);
    smtp = lerConfigSmtp(c.env);
  } catch (err) {
    console.error('[visto] recuperação de senha indisponível:', err);
    return c.json(
      {
        ok: false,
        code: 'VISTO-SMTP-NAO-CONFIGURADO',
        erro: 'O envio de e-mail não está configurado neste ambiente. Avise o administrador.',
      },
      503,
    );
  }

  const rows = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);
  const user = rows[0];
  if (user) {
    const token = randomHex(20);
    const now = new Date();
    const tokenId = createId('rst');
    await db.insert(tokensReset).values({
      id: tokenId,
      usuarioId: user.id,
      tokenHash: await sha256Hex(token),
      expiraEm: new Date(now.getTime() + RESET_VALIDADE_MIN * 60_000).toISOString(),
      criadoEm: now.toISOString(),
    });
    try {
      await enviarEmail(
        smtp,
        montarEmailRecuperacao({
          destino: user.email,
          nome: user.nome,
          link: `${appUrl}/recuperar?token=${token}`,
          validadeMinutos: RESET_VALIDADE_MIN,
        }),
        abrirSocketWorkers,
      );
    } catch (err) {
      console.error('[visto] falha ao enviar e-mail de recuperação:', err);
      await db.delete(tokensReset).where(eq(tokensReset.id, tokenId));
      return c.json(
        {
          ok: false,
          code: 'VISTO-SMTP-FALHA',
          erro: 'Não foi possível enviar o e-mail de redefinição agora. Tente novamente em instantes.',
        },
        502,
      );
    }
  }

  return c.json({
    ok: true,
    mensagem: 'Se o e-mail estiver cadastrado, enviamos um link de redefinição para ele.',
  });
});

authRoutes.post('/api/auth/redefinir', async (c) => {
  const db = createDb(c.env.DB);
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;
  const token = (body.token ?? '').trim();
  const novaSenha = body.novaSenha ?? '';
  if (!token || novaSenha.length < 6) {
    return c.json({ ok: false, erro: 'Token inválido ou senha menor que 6 caracteres.' }, 400);
  }

  const tokenHash = await sha256Hex(token);
  const rows = await db
    .select()
    .from(tokensReset)
    .where(and(eq(tokensReset.tokenHash, tokenHash)))
    .limit(1);
  const rst = rows[0];
  if (!rst || rst.usadoEm || new Date(rst.expiraEm).getTime() < Date.now()) {
    return c.json({ ok: false, erro: 'Link de redefinição inválido ou expirado.' }, 400);
  }

  const nowIso = new Date().toISOString();
  const senhaHash = await hashPassword(novaSenha);
  await db.update(usuarios).set({ senhaHash }).where(eq(usuarios.id, rst.usuarioId));
  await db.update(tokensReset).set({ usadoEm: nowIso }).where(eq(tokensReset.id, rst.id));
  await db.delete(sessoes).where(eq(sessoes.usuarioId, rst.usuarioId));
  await registrarAuditoria(
    db,
    rst.usuarioId,
    'auth.senha_redefinida',
    'Senha redefinida via token',
  );
  return c.json({ ok: true });
});
