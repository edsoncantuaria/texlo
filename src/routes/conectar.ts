import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { tradutorDe } from '../i18n/request';
import { loadConfiguracao, resolveUsuario } from '../auth';
import { registrarAuditoria } from '../auditoria';
import { createDb } from '../db/client';
import { configuracoes } from '../db/schema';
import type { Env } from '../types';
import { somenteDigitos } from '../whatsapp/meta-client';
import { obterProvider } from '../whatsapp/provider';

export const conectarRoutes = new Hono<{ Bindings: Env }>();

conectarRoutes.get('/api/conectar', async (c) => {
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  return c.json({ ok: true, configuracao: await loadConfiguracao(db, user.id, c.env) });
});

/** Consulta o número na Graph API e grava o que a Meta devolveu. */
conectarRoutes.post('/api/conectar/verificar', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);
  await loadConfiguracao(db, user.id, c.env);

  const provider = await obterProvider(c.env, db, user.id);
  try {
    const numero = await provider.consultarNumero();
    await db
      .update(configuracoes)
      .set({
        phoneNumberId: (c.env.META_PHONE_NUMBER_ID ?? '').trim(),
        numeroConectado: numero.numeroExibicao,
        nomeExibicao: numero.nomeVerificado,
        verificado: 1,
        atualizadoEm: new Date().toISOString(),
      })
      .where(eq(configuracoes.usuarioId, user.id));
    await registrarAuditoria(
      db,
      user.id,
      'onboarding.numero_verificado',
      'Número verificado na Meta',
    );
  } catch (err) {
    await db
      .update(configuracoes)
      .set({ verificado: 0, atualizadoEm: new Date().toISOString() })
      .where(eq(configuracoes.usuarioId, user.id));
    return c.json(
      {
        ok: false,
        code: 'TEXLO-META-VERIFICACAO',
        erro: t('api.meta_recusa_numero', {
          detalhe: err instanceof Error ? err.message : t('api.desconhecido'),
        }),
      },
      502,
    );
  }
  return c.json({ ok: true, configuracao: await loadConfiguracao(db, user.id, c.env) });
});

conectarRoutes.post('/api/conectar/testar', async (c) => {
  const t = tradutorDe(c);
  const db = createDb(c.env.DB);
  const user = await resolveUsuario(c, db);
  if (!user) return c.json({ ok: false, erro: tradutorDe(c)('erro.nao_autenticado') }, 401);

  const body = (await c.req.json().catch(() => ({}))) as { texto?: string; destino?: string };
  const destino = somenteDigitos(body.destino ?? '');
  if (destino.length < 10 || destino.length > 15) {
    return c.json({ ok: false, erro: t('api.destino') }, 400);
  }
  const texto = (body.texto ?? '').trim() || t('onb.mensagem_padrao');
  if (texto.length > 4096) {
    return c.json({ ok: false, erro: t('api.teste_longo') }, 400);
  }

  const provider = await obterProvider(c.env, db, user.id);
  const envio = await provider.enviar({ para: destino, tipo: 'texto', corpo: texto });
  await registrarAuditoria(db, user.id, 'onboarding.teste_envio', 'Mensagem de teste enviada', {
    destino: `+${destino}`,
    wabaMessageId: envio.wabaMessageId,
    ok: envio.ok,
  });
  if (!envio.ok) {
    return c.json(
      {
        ok: false,
        code: 'TEXLO-META-ENVIO',
        erro: t('api.meta_envio', { detalhe: envio.erro ?? '' }),
      },
      502,
    );
  }
  return c.json({
    ok: true,
    wabaMessageId: envio.wabaMessageId,
    destino: `+${destino}`,
    aviso: t('api.teste_aviso'),
  });
});
