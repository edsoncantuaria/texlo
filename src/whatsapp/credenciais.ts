import type { Env } from '../types';

export const GRAPH_BASE_URL_PADRAO = 'https://graph.facebook.com/v21.0';

export interface CredenciaisMeta {
  appId: string;
  appSecret: string;
  wabaId: string;
  phoneNumberId: string;
  accessToken: string;
  verifyToken: string;
  graphBaseUrl: string;
}

type EnvMeta = Pick<
  Env,
  | 'META_APP_ID'
  | 'META_APP_SECRET'
  | 'META_WABA_ID'
  | 'META_PHONE_NUMBER_ID'
  | 'META_ACCESS_TOKEN'
  | 'META_WEBHOOK_VERIFY_TOKEN'
  | 'META_GRAPH_BASE_URL'
>;

const NOMES_OBRIGATORIOS = [
  'META_APP_ID',
  'META_APP_SECRET',
  'META_WABA_ID',
  'META_PHONE_NUMBER_ID',
  'META_ACCESS_TOKEN',
  'META_WEBHOOK_VERIFY_TOKEN',
] as const;

export class CredenciaisMetaAusentes extends Error {
  readonly faltando: string[];

  constructor(faltando: string[]) {
    super(`Credenciais da Meta ausentes: ${faltando.join(', ')}.`);
    this.name = 'CredenciaisMetaAusentes';
    this.faltando = faltando;
  }
}

export function variaveisMetaAusentes(env: EnvMeta): string[] {
  return NOMES_OBRIGATORIOS.filter((nome) => !(env[nome] ?? '').trim());
}

export function lerCredenciaisMeta(env: EnvMeta): CredenciaisMeta {
  const faltando = variaveisMetaAusentes(env);
  if (faltando.length > 0) throw new CredenciaisMetaAusentes(faltando);
  return {
    appId: (env.META_APP_ID ?? '').trim(),
    appSecret: (env.META_APP_SECRET ?? '').trim(),
    wabaId: (env.META_WABA_ID ?? '').trim(),
    phoneNumberId: (env.META_PHONE_NUMBER_ID ?? '').trim(),
    accessToken: (env.META_ACCESS_TOKEN ?? '').trim(),
    verifyToken: (env.META_WEBHOOK_VERIFY_TOKEN ?? '').trim(),
    graphBaseUrl:
      (env.META_GRAPH_BASE_URL ?? '').trim().replace(/\/$/, '') || GRAPH_BASE_URL_PADRAO,
  };
}

export function mascarar(valor: string | undefined): string {
  const v = (valor ?? '').trim();
  if (!v) return '';
  return v.length <= 8 ? '••••' : `${v.slice(0, 4)}…${v.slice(-4)}`;
}
