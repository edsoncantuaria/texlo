import { createId } from '../auth';
import type { MensagemTipo } from '../types';

export interface EnvioPayload {
  para: string;
  tipo: Exclude<MensagemTipo, 'nota'>;
  corpo: string;
  templateNome?: string;
  variaveis?: string[];
  midiaNome?: string;
  botoes?: string[];
  listaOpcoes?: string[];
}

export interface EnvioResultado {
  ok: boolean;
  wabaMessageId: string;
  modo: 'simulador' | 'meta';
  estadoInicial: 'enviada' | 'falha';
  numeroDestinoEfetivo: string;
  erro?: string;
}

export interface WhatsAppProvider {
  readonly nome: 'simulador' | 'meta';
  enviar(payload: EnvioPayload): Promise<EnvioResultado>;
}

export const NUMERO_SIMULADO_PADRAO = '+55 (11) 90000-0000';

export class SimuladorProvider implements WhatsAppProvider {
  readonly nome = 'simulador' as const;
  private readonly numeroSimulado: string;

  constructor(numeroSimulado: string = NUMERO_SIMULADO_PADRAO) {
    this.numeroSimulado = numeroSimulado;
  }

  async enviar(_payload: EnvioPayload): Promise<EnvioResultado> {
    return {
      ok: true,
      wabaMessageId: `wamid.sim.${createId('msg')}`,
      modo: 'simulador',
      estadoInicial: 'enviada',
      numeroDestinoEfetivo: this.numeroSimulado,
    };
  }
}

export class MetaProvider implements WhatsAppProvider {
  readonly nome = 'meta' as const;
  private readonly phoneNumberId: string;
  private readonly accessToken: string;
  private readonly timeoutMs: number;

  constructor(phoneNumberId: string, accessToken: string, timeoutMs = 8000) {
    this.phoneNumberId = phoneNumberId;
    this.accessToken = accessToken;
    this.timeoutMs = timeoutMs;
  }

  async enviar(payload: EnvioPayload): Promise<EnvioResultado> {
    const url = `https://graph.facebook.com/v21.0/${this.phoneNumberId}/messages`;
    const body = this.montarBody(payload);

    for (let tentativa = 0; tentativa < 2; tentativa += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = (await res.json()) as { messages?: Array<{ id?: string }> };
          return {
            ok: true,
            wabaMessageId: data.messages?.[0]?.id ?? `wamid.meta.${createId('msg')}`,
            modo: 'meta',
            estadoInicial: 'enviada',
            numeroDestinoEfetivo: payload.para,
          };
        }
        if (tentativa === 1) {
          return {
            ok: false,
            wabaMessageId: '',
            modo: 'meta',
            estadoInicial: 'falha',
            numeroDestinoEfetivo: payload.para,
            erro: `Meta Cloud API retornou HTTP ${res.status}`,
          };
        }
      } catch (err) {
        clearTimeout(timer);
        if (tentativa === 1) {
          return {
            ok: false,
            wabaMessageId: '',
            modo: 'meta',
            estadoInicial: 'falha',
            numeroDestinoEfetivo: payload.para,
            erro: err instanceof Error ? err.message : 'Falha de rede na Meta Cloud API',
          };
        }
      }
    }

    return {
      ok: false,
      wabaMessageId: '',
      modo: 'meta',
      estadoInicial: 'falha',
      numeroDestinoEfetivo: payload.para,
      erro: 'Tentativas esgotadas na Meta Cloud API',
    };
  }

  private montarBody(payload: EnvioPayload): Record<string, unknown> {
    const to = payload.para.replace(/\D/g, '');
    if (payload.tipo === 'template' && payload.templateNome) {
      return {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: payload.templateNome,
          language: { code: 'pt_BR' },
          components: payload.variaveis?.length
            ? [
                {
                  type: 'body',
                  parameters: payload.variaveis.map((v) => ({ type: 'text', text: v })),
                },
              ]
            : [],
        },
      };
    }
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: payload.corpo },
    };
  }
}

export function criarWhatsAppProvider(opts: {
  phoneNumberId?: string;
  accessToken?: string;
  numeroSimulado?: string;
}): WhatsAppProvider {
  const token = (opts.accessToken ?? '').trim();
  const phoneId = (opts.phoneNumberId ?? '').trim();
  if (!token || !phoneId || token.includes('exemplo')) {
    return new SimuladorProvider(opts.numeroSimulado ?? NUMERO_SIMULADO_PADRAO);
  }
  return new MetaProvider(phoneId, token);
}
