export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  APP_URL?: string;
  APP_ENV?: string;
  WHATSAPP_MODE?: string;
  META_APP_ID?: string;
  META_PHONE_NUMBER_ID?: string;
  META_ACCESS_TOKEN?: string;
  META_WEBHOOK_SECRET?: string;
  META_WEBHOOK_VERIFY_TOKEN?: string;
}

export interface UsuarioContext {
  id: string;
  nome: string;
  email: string;
  cargo: string;
  iniciais: string;
  empresaNome: string;
  empresaDesde: string;
  planoNome: string;
  isDemo: boolean;
  authenticated: boolean;
}

export interface ConfiguracaoMeta {
  id: string;
  usuarioId: string;
  appId: string;
  phoneNumberId: string;
  numeroConectado: string;
  nomeExibicao: string;
  verificado: boolean;
  numeroSimulado: string;
  tokenMascarado: string;
  tokenExemploCompleto: string;
  webhookUrl: string;
  webhookSegredoMascarado: string;
  webhookSegredoCompleto: string;
  passoAtual: number;
  passosStatus: Record<string, 'feito' | 'atual' | 'bloqueado'>;
  foraHorarioAtivo: boolean;
  foraHorarioInicio: string;
  foraHorarioFim: string;
  foraHorarioMsg: string;
  modoAmbiente: 'teste' | 'producao';
}

export type ConversaStatus = 'aberta' | 'aguardando' | 'resolvida';
export type MensagemDirecao = 'entrada' | 'saida' | 'nota';
export type MensagemTipo = 'texto' | 'template' | 'midia' | 'botoes' | 'lista' | 'nota';
export type MensagemEstado = 'enviada' | 'entregue' | 'lida' | 'falha';
export type TemplateStatus = 'aprovado' | 'pendente' | 'rejeitado';
export type CampanhaStatus = 'rascunho' | 'agendada' | 'enviando' | 'concluida' | 'cancelada';

export interface AtendenteResumo {
  id: string;
  nome: string;
  iniciais: string;
  cargo: string;
  respondidas: number;
  tempoMedio: string;
}

export interface MetricaDiariaItem {
  dia: string;
  dataIso: string;
  enviadas: number;
  entregues: number;
  lidas: number;
  respondidas: number;
}

export interface PlanoItem {
  id: string;
  nome: string;
  precoLabel: string;
  periodo: string;
  destaque: boolean;
  badge: string;
  descricao: string;
  cta: string;
  href: string;
}
