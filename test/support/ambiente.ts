import { createHmac } from 'node:crypto';

/** Valores usados só nos testes e2e; nenhum deles é uma credencial real. */
export const E2E = {
  appUrl: 'http://127.0.0.1:8789',
  graphPort: 18790,
  smtpPort: 18791,
  persist: '.wrangler/e2e-state',
  metaToken: 'tok-e2e-0123456789',
  metaAppSecret: 'segredo-app-e2e',
  metaVerifyToken: 'verifica-e2e',
  metaPhoneId: '100200300',
  metaWabaId: '900800700',
  senha: 'senha-e2e-123',
  email: 'e2e@texlo.test',
  smtpFrom: 'Texlo <nao-responda@texlo.test>',
} as const;

export function assinarPayload(corpo: string): string {
  return `sha256=${createHmac('sha256', E2E.metaAppSecret).update(corpo).digest('hex')}`;
}

export function payloadStatus(
  wamid: string,
  status: 'sent' | 'delivered' | 'read' | 'failed',
): string {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: E2E.metaWabaId,
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { phone_number_id: E2E.metaPhoneId },
              statuses: [
                {
                  id: wamid,
                  status,
                  ...(status === 'failed'
                    ? {
                        errors: [
                          { code: 131047, title: 'Janela expirada', message: 'Re-engagement' },
                        ],
                      }
                    : {}),
                },
              ],
            },
          },
        ],
      },
    ],
  });
}

export function payloadMensagem(
  id: string,
  de: string,
  texto: string,
  nome = 'Cliente Novo',
): string {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: E2E.metaWabaId,
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { phone_number_id: E2E.metaPhoneId },
              contacts: [{ wa_id: de, profile: { name: nome } }],
              messages: [{ id, from: de, type: 'text', text: { body: texto } }],
            },
          },
        ],
      },
    ],
  });
}

export function payloadTemplate(nome: string, evento: 'APPROVED' | 'REJECTED'): string {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: E2E.metaWabaId,
        changes: [
          {
            field: 'message_template_status_update',
            value: { event: evento, message_template_name: nome, reason: 'NONE' },
          },
        ],
      },
    ],
  });
}
