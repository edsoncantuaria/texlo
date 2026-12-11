import type { MensagemTipo } from '../types';
import type { CredenciaisMeta } from './credenciais';

export interface EnvioPayload {
  para: string;
  tipo: Exclude<MensagemTipo, 'nota'>;
  corpo: string;
  templateNome?: string;
  templateIdioma?: string;
  variaveis?: string[];
  botoes?: string[];
  listaOpcoes?: string[];
}

export interface EnvioResultado {
  ok: boolean;
  wabaMessageId: string;
  estadoInicial: 'enviada' | 'falha';
  erro?: string;
}

export interface NumeroMeta {
  numeroExibicao: string;
  nomeVerificado: string;
}

export interface TemplateSubmissao {
  nome: string;
  categoria: string;
  idioma: string;
  corpo: string;
  exemplos: string[];
}

export interface TemplateRemoto {
  nome: string;
  idioma: string;
  status: 'aprovado' | 'pendente' | 'rejeitado';
  motivo?: string;
}

export interface WhatsAppProvider {
  enviar(payload: EnvioPayload): Promise<EnvioResultado>;
  consultarNumero(): Promise<NumeroMeta>;
  submeterTemplate(t: TemplateSubmissao): Promise<TemplateRemoto['status']>;
  excluirTemplate(nome: string): Promise<void>;
  listarTemplates(): Promise<TemplateRemoto[]>;
}

const CATEGORIA_META: Record<string, string> = {
  Utilidade: 'UTILITY',
  Marketing: 'MARKETING',
  Autenticação: 'AUTHENTICATION',
};

function statusDeTemplate(bruto?: string): TemplateRemoto['status'] {
  if (bruto === 'APPROVED') return 'aprovado';
  if (bruto === 'REJECTED' || bruto === 'DISABLED' || bruto === 'PAUSED') return 'rejeitado';
  return 'pendente';
}

interface GraphErro {
  error?: { message?: string; code?: number };
}

const TIMEOUT_MS = 8000;

export function somenteDigitos(telefone: string): string {
  return telefone.replace(/\D/g, '');
}

function montarBody(payload: EnvioPayload): Record<string, unknown> {
  const base = { messaging_product: 'whatsapp', to: somenteDigitos(payload.para) };
  if (payload.tipo === 'template' && payload.templateNome) {
    return {
      ...base,
      type: 'template',
      template: {
        name: payload.templateNome,
        language: { code: payload.templateIdioma ?? 'pt_BR' },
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
  if (payload.tipo === 'botoes' && payload.botoes?.length) {
    return {
      ...base,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: payload.corpo },
        action: {
          buttons: payload.botoes.slice(0, 3).map((titulo, i) => ({
            type: 'reply',
            reply: { id: `btn_${i + 1}`, title: titulo.slice(0, 20) },
          })),
        },
      },
    };
  }
  if (payload.tipo === 'lista' && payload.botoes?.length) {
    return {
      ...base,
      type: 'interactive',
      interactive: {
        type: 'list',
        body: { text: payload.corpo },
        action: {
          button: 'Opções',
          sections: [
            {
              title: 'Opções',
              rows: payload.botoes.slice(0, 10).map((titulo, i) => ({
                id: `opt_${i + 1}`,
                title: titulo.slice(0, 24),
              })),
            },
          ],
        },
      },
    };
  }
  return { ...base, type: 'text', text: { body: payload.corpo } };
}

export class MetaProvider implements WhatsAppProvider {
  private readonly cred: CredenciaisMeta;

  constructor(cred: CredenciaisMeta) {
    this.cred = cred;
  }

  private async chamar(path: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      return await fetch(`${this.cred.graphBaseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.cred.accessToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async enviar(payload: EnvioPayload): Promise<EnvioResultado> {
    try {
      const res = await this.chamar(`/${this.cred.phoneNumberId}/messages`, {
        method: 'POST',
        body: JSON.stringify(montarBody(payload)),
      });
      const data = (await res.json().catch(() => ({}))) as GraphErro & {
        messages?: Array<{ id?: string }>;
      };
      const id = data.messages?.[0]?.id;
      if (res.ok && id) return { ok: true, wabaMessageId: id, estadoInicial: 'enviada' };
      const detalhe = data.error?.message ?? `HTTP ${res.status}`;
      return {
        ok: false,
        wabaMessageId: '',
        estadoInicial: 'falha',
        erro: `Meta Cloud API recusou o envio: ${detalhe}`,
      };
    } catch (err) {
      return {
        ok: false,
        wabaMessageId: '',
        estadoInicial: 'falha',
        erro: err instanceof Error ? err.message : 'Falha de rede na Meta Cloud API',
      };
    }
  }

  async consultarNumero(): Promise<NumeroMeta> {
    const res = await this.chamar(
      `/${this.cred.phoneNumberId}?fields=display_phone_number,verified_name`,
      { method: 'GET' },
    );
    const data = (await res.json().catch(() => ({}))) as GraphErro & {
      display_phone_number?: string;
      verified_name?: string;
    };
    if (!res.ok || !data.display_phone_number) {
      throw new Error(data.error?.message ?? `Meta Cloud API retornou HTTP ${res.status}`);
    }
    return {
      numeroExibicao: data.display_phone_number,
      nomeVerificado: data.verified_name ?? '',
    };
  }

  private async graph<T>(path: string, init: RequestInit): Promise<T> {
    const res = await this.chamar(path, init);
    const data = (await res.json().catch(() => ({}))) as GraphErro & T;
    if (!res.ok)
      throw new Error(data.error?.message ?? `Meta Cloud API retornou HTTP ${res.status}`);
    return data;
  }

  async submeterTemplate(t: TemplateSubmissao): Promise<TemplateRemoto['status']> {
    const corpo: Record<string, unknown> = { type: 'BODY', text: t.corpo };
    if (t.exemplos.length > 0) corpo.example = { body_text: [t.exemplos] };
    const data = await this.graph<{ status?: string }>(`/${this.cred.wabaId}/message_templates`, {
      method: 'POST',
      body: JSON.stringify({
        name: t.nome,
        category: CATEGORIA_META[t.categoria] ?? 'UTILITY',
        language: t.idioma,
        components: [corpo],
      }),
    });
    return statusDeTemplate(data.status);
  }

  async excluirTemplate(nome: string): Promise<void> {
    await this.graph(`/${this.cred.wabaId}/message_templates?name=${encodeURIComponent(nome)}`, {
      method: 'DELETE',
    });
  }

  async listarTemplates(): Promise<TemplateRemoto[]> {
    const data = await this.graph<{
      data?: Array<{ name: string; language: string; status?: string; rejected_reason?: string }>;
    }>(
      `/${this.cred.wabaId}/message_templates?fields=name,language,status,rejected_reason&limit=200`,
      {
        method: 'GET',
      },
    );
    return (data.data ?? []).map((r) => ({
      nome: r.name,
      idioma: r.language,
      status: statusDeTemplate(r.status),
      motivo: r.rejected_reason && r.rejected_reason !== 'NONE' ? r.rejected_reason : undefined,
    }));
  }
}
