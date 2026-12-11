import type { WebhookPayloadEntrada } from './webhook';

export interface EventoMeta {
  /** Nulo para eventos de nível de conta (ex.: status de template). */
  phoneNumberId: string | null;
  evento: WebhookPayloadEntrada;
}

interface MetaMensagem {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: {
    button_reply?: { title?: string };
    list_reply?: { title?: string };
  };
}

interface MetaStatus {
  id?: string;
  status?: string;
  errors?: Array<{ code?: number; title?: string; message?: string }>;
}

interface MetaValue {
  metadata?: { phone_number_id?: string };
  contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
  messages?: MetaMensagem[];
  statuses?: MetaStatus[];
  event?: string;
  message_template_name?: string;
  reason?: string;
}

interface MetaPayload {
  object?: string;
  entry?: Array<{ changes?: Array<{ field?: string; value?: MetaValue }> }>;
}

const STATUS_TEMPLATE = {
  APPROVED: 'aprovado',
  REJECTED: 'rejeitado',
  PENDING: 'pendente',
} as const;

const STATUS_MENSAGEM = new Set(['sent', 'delivered', 'read', 'failed']);

function textoDaMensagem(m: MetaMensagem): string {
  if (m.type === 'text') return m.text?.body ?? '';
  if (m.type === 'button') return m.button?.text ?? '';
  if (m.type === 'interactive') {
    return m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? '';
  }
  return `[${m.type ?? 'mensagem'} recebida — abra no app do WhatsApp para ver o conteúdo]`;
}

export function extrairEventosMeta(payload: unknown): EventoMeta[] {
  const p = payload as MetaPayload | null;
  if (!p || p.object !== 'whatsapp_business_account') return [];
  const eventos: EventoMeta[] = [];

  for (const entry of p.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (!v) continue;

      if (change.field === 'message_template_status_update') {
        const status = STATUS_TEMPLATE[v.event as keyof typeof STATUS_TEMPLATE];
        if (status && v.message_template_name) {
          eventos.push({
            phoneNumberId: null,
            evento: {
              id: `tpl:${v.message_template_name}:${v.event}`,
              event: 'template.status_update',
              template: v.message_template_name,
              status,
              motivo: v.reason && v.reason !== 'NONE' ? v.reason : undefined,
            },
          });
        }
        continue;
      }

      if (change.field !== 'messages') continue;
      const phoneNumberId = v.metadata?.phone_number_id ?? null;

      for (const m of v.messages ?? []) {
        if (!m.id || !m.from) continue;
        const nome = v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name;
        eventos.push({
          phoneNumberId,
          evento: {
            id: m.id,
            event: 'messages.inbound',
            from: m.from,
            name: nome,
            text: textoDaMensagem(m),
            message_id: m.id,
          },
        });
      }

      for (const s of v.statuses ?? []) {
        if (!s.id || !s.status || !STATUS_MENSAGEM.has(s.status)) continue;
        const erro = s.errors?.[0];
        eventos.push({
          phoneNumberId,
          evento: {
            id: `${s.id}:${s.status}`,
            event: 'messages.status',
            message_id: s.id,
            status: s.status as WebhookPayloadEntrada['status'],
            motivo: erro
              ? `${erro.title ?? 'Erro'}${erro.message ? `: ${erro.message}` : ''}`
              : undefined,
          },
        });
      }
    }
  }
  return eventos;
}
