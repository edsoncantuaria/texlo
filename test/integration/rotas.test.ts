import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { createDb } from '../../src/db/client';
import {
  campanhaDestinatarios,
  campanhas,
  contatos,
  templates,
  tokensReset,
  usuarios,
} from '../../src/db/schema';
import { app } from '../../src/index';
import type { Env } from '../../src/types';
import { despacharCampanhasVencidas, dispararLote } from '../../src/whatsapp/campanha-envio';
import type { WhatsAppProvider } from '../../src/whatsapp/meta-client';

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let env: Env;

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({ persist: false });
  env = { DB: proxy.env.DB };
  const sql = readFileSync('schema.sql', 'utf8').replace(/^--.*$/gm, '');
  for (const stmt of sql.split(';').map((s) => s.trim())) {
    if (stmt) await env.DB.prepare(stmt).run();
  }
  await createDb(env.DB).insert(usuarios).values({
    id: 'usr_1',
    nome: 'Operadora',
    email: 'op@dominio.test',
    senhaHash: 'x',
    criadoEm: '2026-01-01T00:00:00Z',
  });
});

afterAll(async () => {
  await proxy.dispose();
});

const recuperar = (extra: Partial<Env>) =>
  app.request(
    '/api/auth/recuperar',
    { method: 'POST', body: JSON.stringify({ email: 'op@dominio.test' }) },
    { ...env, ...extra },
  );

describe('Falhas visíveis sem configuração', () => {
  it('recuperação de senha sem SMTP responde 503 e não gera token', async () => {
    const res = await recuperar({ APP_URL: 'https://visto.dominio.test' });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ ok: false, code: 'VISTO-SMTP-NAO-CONFIGURADO' });
    expect(await createDb(env.DB).select().from(tokensReset)).toHaveLength(0);
  });

  it('falha de envio SMTP responde 502 e descarta o token', async () => {
    const res = await recuperar({
      APP_URL: 'https://visto.dominio.test',
      SMTP_HOST: 'smtp.dominio.test',
      SMTP_PORT: '587',
      SMTP_FROM: 'a@dominio.test',
    });
    expect(res.status).toBe(502);
    expect(await createDb(env.DB).select().from(tokensReset)).toHaveLength(0);
  });

  it('webhook sem segredo é 503; sem assinatura válida é 401', async () => {
    const post = (extra: Partial<Env>) =>
      app.request('/webhooks/whatsapp', { method: 'POST', body: '{}' }, { ...env, ...extra });
    expect((await post({})).status).toBe(503);
    expect((await post({ META_APP_SECRET: 's' })).status).toBe(401);
  });

  it('desafio do webhook exige o verify_token', async () => {
    const desafio = (token: string) =>
      app.request(
        `/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=42`,
        {},
        { ...env, META_WEBHOOK_VERIFY_TOKEN: 'certo' },
      );
    expect(await (await desafio('certo')).text()).toBe('42');
    expect((await desafio('errado')).status).toBe(403);
  });
});

describe('Disparo de campanha', () => {
  it('não repete destinatário em execuções concorrentes nem reabre campanha cancelada', async () => {
    const db = createDb(env.DB);
    const agora = new Date().toISOString();
    await db.insert(templates).values({
      id: 'tpl_1',
      usuarioId: 'usr_1',
      nome: 'aviso',
      categoria: 'Utilidade',
      status: 'aprovado',
      corpo: 'Oi',
      atualizadoLabel: 'hoje',
      criadoEm: agora,
    });
    const base = {
      usuarioId: 'usr_1',
      templateNome: 'aviso',
      listaNome: 'opt-in',
      agendadaPara: '01/01/2026 10:00',
      criadaEm: agora,
    };
    await db.insert(campanhas).values([
      { ...base, id: 'camp_1', nome: 'Ativa', status: 'agendada' },
      { ...base, id: 'camp_2', nome: 'Cancelada', status: 'cancelada' },
    ]);
    for (const [i, campanhaId] of ['camp_1', 'camp_1', 'camp_1', 'camp_2'].entries()) {
      await db.insert(contatos).values({
        id: `ct_${i}`,
        usuarioId: 'usr_1',
        nome: `C${i}`,
        iniciais: 'CC',
        telefone: `+55119000000${i}`,
        criadoEm: agora,
      });
      await db.insert(campanhaDestinatarios).values({
        id: `cd_${i}`,
        campanhaId,
        contatoId: `ct_${i}`,
        telefone: `+55119000000${i}`,
      });
    }
    const enviados: string[] = [];
    const provider = {
      enviar: async ({ para }: { para: string }) => {
        enviados.push(para);
        return { ok: true, wabaMessageId: `w${enviados.length}`, estadoInicial: 'enviada' };
      },
    } as unknown as WhatsAppProvider;

    await Promise.all([
      dispararLote(db, provider, 'camp_1'),
      dispararLote(db, provider, 'camp_1'),
      dispararLote(db, provider, 'camp_2'),
    ]);

    expect(enviados).toHaveLength(3);
    expect(new Set(enviados).size).toBe(3);
    const [c1] = await db.select().from(campanhas).where(eq(campanhas.id, 'camp_1'));
    expect(c1).toMatchObject({ status: 'concluida', enviadas: 3 });
  });

  it('cron sem credenciais da Meta não marca nada como enviado', async () => {
    const db = createDb(env.DB);
    await db.update(campanhas).set({ status: 'agendada' }).where(eq(campanhas.id, 'camp_2'));
    expect(await despacharCampanhasVencidas(env, db)).toBe(0);
    const [d] = await db
      .select()
      .from(campanhaDestinatarios)
      .where(eq(campanhaDestinatarios.campanhaId, 'camp_2'));
    expect(d?.status).toBe('pendente');
  });
});
