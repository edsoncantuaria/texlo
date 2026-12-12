import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const usuarios = sqliteTable('usuarios', {
  id: text('id').primaryKey(),
  nome: text('nome').notNull(),
  email: text('email').notNull().unique(),
  senhaHash: text('senha_hash').notNull(),
  cargo: text('cargo').notNull().default('Administradora'),
  iniciais: text('iniciais').notNull().default('VS'),
  empresaNome: text('empresa_nome').notNull().default('Minha Empresa'),
  empresaDesde: text('empresa_desde').notNull().default(''),
  planoNome: text('plano_nome').notNull().default('Essencial'),
  criadoEm: text('criado_em').notNull(),
});

export const sessoes = sqliteTable('sessoes', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiraEm: text('expira_em').notNull(),
  criadoEm: text('criado_em').notNull(),
});

export const tokensReset = sqliteTable('tokens_reset', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiraEm: text('expira_em').notNull(),
  usadoEm: text('usado_em'),
  criadoEm: text('criado_em').notNull(),
});

export const contatos = sqliteTable('contatos', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  nome: text('nome').notNull(),
  iniciais: text('iniciais').notNull(),
  telefone: text('telefone').notNull(),
  optIn: integer('opt_in').notNull().default(1),
  tagsJson: text('tags_json').notNull().default('[]'),
  notasJson: text('notas_json').notNull().default('[]'),
  atendente: text('atendente').notNull().default('Equipe'),
  fotoUrl: text('foto_url').notNull().default(''),
  criadoEm: text('criado_em').notNull(),
});

export const conversas = sqliteTable('conversas', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  contatoId: text('contato_id').notNull(),
  status: text('status').notNull().default('aberta'),
  atendente: text('atendente').notNull().default('Equipe'),
  janelaAbertaEm: text('janela_aberta_em').notNull(),
  janelaExpiraEm: text('janela_expira_em').notNull(),
  janelaRestanteLabel: text('janela_restante_label').notNull().default('24h00'),
  janelaPct: integer('janela_pct').notNull().default(100),
  janelaUrgente: integer('janela_urgente').notNull().default(0),
  atualizadaEm: text('atualizada_em').notNull(),
});

export const mensagens = sqliteTable('mensagens', {
  id: text('id').primaryKey(),
  conversaId: text('conversa_id').notNull(),
  usuarioId: text('usuario_id').notNull(),
  direcao: text('direcao').notNull(),
  tipo: text('tipo').notNull().default('texto'),
  corpo: text('corpo').notNull(),
  metaJson: text('meta_json').notNull().default('{}'),
  estado: text('estado').notNull().default('enviada'),
  wabaMessageId: text('waba_message_id'),
  horaLabel: text('hora_label').notNull(),
  criadaEm: text('criada_em').notNull(),
});

export const templates = sqliteTable('templates', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  nome: text('nome').notNull(),
  categoria: text('categoria').notNull(),
  idioma: text('idioma').notNull().default('pt_BR'),
  status: text('status').notNull().default('pendente'),
  corpo: text('corpo').notNull(),
  exemplosJson: text('exemplos_json').notNull().default('[]'),
  motivoRejeicao: text('motivo_rejeicao'),
  atualizadoLabel: text('atualizado_label').notNull(),
  criadoEm: text('criado_em').notNull(),
});

export const campanhas = sqliteTable('campanhas', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  nome: text('nome').notNull(),
  templateNome: text('template_nome').notNull(),
  listaNome: text('lista_nome').notNull(),
  status: text('status').notNull().default('rascunho'),
  agendadaPara: text('agendada_para').notNull(),
  destinatariosQtd: integer('destinatarios_qtd').notNull().default(0),
  enviadas: integer('enviadas').notNull().default(0),
  entregues: integer('entregues').notNull().default(0),
  lidas: integer('lidas').notNull().default(0),
  respondidas: integer('respondidas').notNull().default(0),
  criadaEm: text('criada_em').notNull(),
});

export const campanhaDestinatarios = sqliteTable('campanha_destinatarios', {
  id: text('id').primaryKey(),
  campanhaId: text('campanha_id').notNull(),
  contatoId: text('contato_id').notNull(),
  telefone: text('telefone').notNull(),
  status: text('status').notNull().default('pendente'),
  wabaMessageId: text('waba_message_id'),
  enviadoEm: text('enviado_em'),
});

export const automacoes = sqliteTable('automacoes', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  nome: text('nome').notNull(),
  gatilho: text('gatilho').notNull(),
  condicao: text('condicao').notNull(),
  resposta: text('resposta').notNull(),
  transferirHumano: integer('transferir_humano').notNull().default(1),
  atendenteDestino: text('atendente_destino').notNull().default('Equipe'),
  ativa: integer('ativa').notNull().default(1),
  ordem: integer('ordem').notNull().default(1),
  criadaEm: text('criada_em').notNull(),
});

export const respostasRapidas = sqliteTable('respostas_rapidas', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  atalho: text('atalho').notNull(),
  titulo: text('titulo').notNull(),
  texto: text('texto').notNull(),
  criadaEm: text('criada_em').notNull(),
});

export const webhookEvents = sqliteTable('webhook_events', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  eventoExternoId: text('evento_externo_id').notNull(),
  tipo: text('tipo').notNull(),
  origem: text('origem').notNull().default('Meta Cloud API'),
  payloadJson: text('payload_json').notNull(),
  statusHttp: integer('status_http').notNull().default(200),
  tentativas: integer('tentativas').notNull().default(1),
  latenciaMs: integer('latencia_ms').notNull().default(80),
  horaLabel: text('hora_label').notNull(),
  processadoEm: text('processado_em'),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  criadoEm: text('criado_em').notNull(),
});

export const eventos = sqliteTable('eventos', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull(),
  tipo: text('tipo').notNull(),
  descricao: text('descricao').notNull(),
  payloadJson: text('payload_json').notNull().default('{}'),
  criadoEm: text('criado_em').notNull(),
});

export const configuracoes = sqliteTable('configuracoes', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull().unique(),
  phoneNumberId: text('phone_number_id').notNull().default(''),
  numeroConectado: text('numero_conectado').notNull().default(''),
  nomeExibicao: text('nome_exibicao').notNull().default(''),
  verificado: integer('verificado').notNull().default(0),
  foraHorarioAtivo: integer('fora_horario_ativo').notNull().default(0),
  foraHorarioInicio: text('fora_horario_inicio').notNull().default('08:00'),
  foraHorarioFim: text('fora_horario_fim').notNull().default('18:00'),
  foraHorarioMsg: text('fora_horario_msg')
    .notNull()
    .default(
      'Olá! No momento estamos fora do horário de atendimento. Deixe sua mensagem e responderemos assim que possível.',
    ),
  atualizadoEm: text('atualizado_em').notNull(),
});

export const rateLimits = sqliteTable('rate_limits', {
  chave: text('chave').primaryKey(),
  contagem: integer('contagem').notNull().default(0),
  janelaExpiraEm: integer('janela_expira_em').notNull(),
});
