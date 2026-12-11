import { afterEach, describe, expect, it, vi } from 'vitest';
import { lerCredenciaisMeta } from '../../src/whatsapp/credenciais';
import { MetaProvider } from '../../src/whatsapp/meta-client';
import { serieDiariaDeMensagens } from '../../src/whatsapp/metricas-reais';
import { proximoEstado } from '../../src/whatsapp/webhook-efeitos';
import { extrairEventosMeta } from '../../src/whatsapp/webhook-meta';
import { payloadMensagem, payloadStatus, payloadTemplate } from '../support/ambiente';

const cred = lerCredenciaisMeta({
  META_APP_ID: '1',
  META_APP_SECRET: 's',
  META_WABA_ID: '2',
  META_PHONE_NUMBER_ID: '3',
  META_ACCESS_TOKEN: 'token-x',
  META_WEBHOOK_VERIFY_TOKEN: 'v',
});

function stubGraph(status: number, corpo: unknown) {
  const fetchFalso = vi.fn(async () => new Response(JSON.stringify(corpo), { status }));
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}

afterEach(() => vi.unstubAllGlobals());

describe('Cliente da Cloud API', () => {
  it('envia template autenticado e devolve o id da Meta', async () => {
    const f = stubGraph(200, { messages: [{ id: 'wamid.1' }] });
    const res = await new MetaProvider(cred).enviar({
      para: '+55 (11) 98765-4321',
      tipo: 'template',
      corpo: 'Oi {{1}}',
      templateNome: 'aviso',
      variaveis: ['Ana'],
    });
    expect(res).toMatchObject({ ok: true, wabaMessageId: 'wamid.1', estadoInicial: 'enviada' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v21.0/3/messages');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer token-x' });
    expect(JSON.parse(String(init.body))).toMatchObject({
      to: '5511987654321',
      type: 'template',
      template: { name: 'aviso' },
    });
  });

  it('marca falha com o motivo quando a Meta recusa', async () => {
    stubGraph(400, { error: { message: 'Número inválido' } });
    const res = await new MetaProvider(cred).enviar({ para: '1', tipo: 'texto', corpo: 'oi' });
    expect(res.ok).toBe(false);
    expect(res.estadoInicial).toBe('falha');
    expect(res.erro).toContain('Número inválido');
  });
});

describe('Payload oficial do webhook', () => {
  it('extrai status, mensagens e status de template', () => {
    const [status] = extrairEventosMeta(JSON.parse(payloadStatus('wamid.9', 'failed')));
    expect(status?.evento).toMatchObject({ message_id: 'wamid.9', status: 'failed' });
    expect(status?.evento.motivo).toContain('Janela expirada');
    const [msg] = extrairEventosMeta(
      JSON.parse(payloadMensagem('wamid.in', '5511900001111', 'olá')),
    );
    expect(msg?.evento).toMatchObject({ event: 'messages.inbound', text: 'olá' });
    const [tpl] = extrairEventosMeta(JSON.parse(payloadTemplate('aviso', 'APPROVED')));
    expect(tpl?.evento).toMatchObject({ template: 'aviso', status: 'aprovado' });
    expect(extrairEventosMeta({ object: 'outro' })).toEqual([]);
  });

  it('o estado só avança e a falha é terminal', () => {
    expect(proximoEstado('enviada', 'entregue')).toBe('entregue');
    expect(proximoEstado('lida', 'entregue')).toBeNull();
    expect(proximoEstado('enviada', 'falha')).toBe('falha');
    expect(proximoEstado('falha', 'lida')).toBeNull();
  });
});

describe('Métricas a partir das mensagens', () => {
  it('conta como respondida só a mensagem lida seguida de resposta', () => {
    const m = (direcao: string, minuto: number, estado = 'lida') => ({
      conversaId: 'c1',
      direcao,
      estado,
      criadaEm: `2026-12-10T10:0${minuto}:00.000Z`,
    });
    const [dia] = serieDiariaDeMensagens(
      [m('entrada', 0), m('saida', 1), m('entrada', 2), m('entrada', 3), m('saida', 4, 'falha')],
      1,
      new Date('2026-12-10T12:00:00Z'),
    );
    expect(dia).toMatchObject({ enviadas: 1, entregues: 1, lidas: 1, respondidas: 1 });
  });
});
