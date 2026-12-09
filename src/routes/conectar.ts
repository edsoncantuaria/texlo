import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { loadConfiguracao, resolveUsuario } from '../auth';
import { createDb } from '../db/client';
import { configuracoes } from '../db/schema';
import type { Env } from '../types';
import { exigirModoTesteOuRegistrar, registrarAuditoria } from '../whatsapp/guard';
import { criarWhatsAppProvider } from '../whatsapp/meta-client';

export const conectarRoutes = new Hono<{ Bindings: Env }>();

conectarRoutes.get('/api/conectar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);
  const cfg = await loadConfiguracao(db, user.id);
  return c.json({ ok: true, configuracao: cfg });
});

conectarRoutes.post('/api/conectar/passo', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const body = (await c.req.json().catch(() => ({}))) as { passo?: number; valor?: string };
  const passo = Number(body.passo);
  const valor = (body.valor ?? '').trim();

  if (![1, 2, 3, 4].includes(passo)) {
    return c.json({ ok: false, erro: 'Passo de onboarding inválido.' }, 400);
  }
  if (!valor) {
    return c.json({ ok: false, erro: 'Preencha o campo deste passo antes de avançar.' }, 400);
  }

  const updates: Partial<typeof configuracoes.$inferInsert> = {
    atualizadoEm: new Date().toISOString(),
  };

  if (passo === 1) {
    if (!/^\d{6,24}$/.test(valor)) {
      return c.json(
        { ok: false, erro: 'Informe um App ID numérico da Meta (6 a 24 dígitos).' },
        400,
      );
    }
    updates.appId = valor;
  } else if (passo === 2) {
    if (valor.length < 10) {
      return c.json({ ok: false, erro: 'Token de acesso inválido (mínimo 10 caracteres).' }, 400);
    }
    const suf = valor.slice(-4);
    updates.tokenMascarado = valor.includes('…') ? valor : `EAAB_exemplo…${suf}`;
  } else if (passo === 3) {
    if (!/^\+?[\d\s()-]{10,20}$/.test(valor)) {
      return c.json(
        { ok: false, erro: 'Informe um número em formato E.164 (ex.: +55 (11) 98765-0000).' },
        400,
      );
    }
    updates.numeroConectado = valor;
    updates.verificado = 1;
  } else if (passo === 4) {
    if (!valor.startsWith('https://') && !valor.startsWith('http://')) {
      return c.json({ ok: false, erro: 'Informe uma URL válida para o webhook.' }, 400);
    }
    updates.webhookUrl = valor;
  }

  const passosStatus = { ...cfg.passosStatus };
  passosStatus[String(passo)] = 'feito';
  if (passo < 4 && passosStatus[String(passo + 1)] !== 'feito') {
    passosStatus[String(passo + 1)] = 'atual';
  }
  const proximoPasso = Math.min(4, passo + 1);
  updates.passosJson = JSON.stringify(passosStatus);
  updates.passoAtual = proximoPasso;

  await db.update(configuracoes).set(updates).where(eq(configuracoes.usuarioId, user.id));
  await registrarAuditoria(db, user.id, 'onboarding.passo', `Passo ${passo} concluído`);

  const atualizada = await loadConfiguracao(db, user.id);
  return c.json({ ok: true, configuracao: atualizada });
});

conectarRoutes.post('/api/conectar/testar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: 'Não autenticado.' }, 401);

  const cfg = await loadConfiguracao(db, user.id);
  const guard = await exigirModoTesteOuRegistrar(
    db,
    c.env,
    user.id,
    'Envio de teste de conexão',
    cfg.modoAmbiente,
  );
  if (!guard.allowed) return c.json({ ok: false, code: guard.code, erro: guard.message }, 403);

  const body = (await c.req.json().catch(() => ({}))) as { texto?: string };
  const texto = (body.texto ?? '').trim() || 'Olá! Conexão Visto verificada com sucesso.';
  if (texto.length > 4096) {
    return c.json({ ok: false, erro: 'A mensagem de teste excede 4096 caracteres.' }, 400);
  }

  const provider = criarWhatsAppProvider({
    phoneNumberId: c.env.META_PHONE_NUMBER_ID,
    accessToken: c.env.META_ACCESS_TOKEN,
    numeroSimulado: cfg.numeroSimulado,
  });
  const envio = await provider.enviar({ para: cfg.numeroSimulado, tipo: 'texto', corpo: texto });

  await registrarAuditoria(db, user.id, 'onboarding.teste_envio', 'Mensagem de teste enviada', {
    destino: envio.numeroDestinoEfetivo,
    wabaMessageId: envio.wabaMessageId,
  });

  return c.json({
    ok: envio.ok,
    wabaMessageId: envio.wabaMessageId,
    destino: envio.numeroDestinoEfetivo,
    modo: envio.modo,
    respostaSimulada: `Confirmação recebida pelo número simulado ${cfg.numeroSimulado} (MODO TESTE).`,
  });
});
