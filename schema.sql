-- Texlo — Schema unificado D1 (Cloudflare Workers + Drizzle ORM)

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  cargo TEXT NOT NULL DEFAULT 'Administradora',
  iniciais TEXT NOT NULL DEFAULT 'VS',
  empresa_nome TEXT NOT NULL DEFAULT 'Minha Empresa',
  empresa_desde TEXT NOT NULL DEFAULT '',
  plano_nome TEXT NOT NULL DEFAULT 'Essencial',
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tokens_reset (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expira_em TEXT NOT NULL,
  usado_em TEXT,
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contatos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  nome TEXT NOT NULL,
  iniciais TEXT NOT NULL,
  telefone TEXT NOT NULL,
  opt_in INTEGER NOT NULL DEFAULT 1,
  tags_json TEXT NOT NULL DEFAULT '[]',
  notas_json TEXT NOT NULL DEFAULT '[]',
  atendente TEXT NOT NULL DEFAULT 'Equipe',
  foto_url TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL,
  UNIQUE(usuario_id, telefone)
);

CREATE TABLE IF NOT EXISTS conversas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  contato_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberta',
  atendente TEXT NOT NULL DEFAULT 'Equipe',
  janela_aberta_em TEXT NOT NULL,
  janela_expira_em TEXT NOT NULL,
  janela_restante_label TEXT NOT NULL DEFAULT '24h00',
  janela_pct INTEGER NOT NULL DEFAULT 100,
  janela_urgente INTEGER NOT NULL DEFAULT 0,
  atualizada_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mensagens (
  id TEXT PRIMARY KEY,
  conversa_id TEXT NOT NULL,
  usuario_id TEXT NOT NULL,
  direcao TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'texto',
  corpo TEXT NOT NULL,
  meta_json TEXT NOT NULL DEFAULT '{}',
  estado TEXT NOT NULL DEFAULT 'enviada',
  waba_message_id TEXT,
  hora_label TEXT NOT NULL,
  criada_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS templates (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  idioma TEXT NOT NULL DEFAULT 'pt_BR',
  status TEXT NOT NULL DEFAULT 'pendente',
  corpo TEXT NOT NULL,
  exemplos_json TEXT NOT NULL DEFAULT '[]',
  motivo_rejeicao TEXT,
  atualizado_label TEXT NOT NULL,
  criado_em TEXT NOT NULL,
  UNIQUE(usuario_id, nome)
);

CREATE TABLE IF NOT EXISTS campanhas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  nome TEXT NOT NULL,
  template_nome TEXT NOT NULL,
  lista_nome TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'rascunho',
  agendada_para TEXT NOT NULL,
  destinatarios_qtd INTEGER NOT NULL DEFAULT 0,
  enviadas INTEGER NOT NULL DEFAULT 0,
  entregues INTEGER NOT NULL DEFAULT 0,
  lidas INTEGER NOT NULL DEFAULT 0,
  respondidas INTEGER NOT NULL DEFAULT 0,
  criada_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS campanha_destinatarios (
  id TEXT PRIMARY KEY,
  campanha_id TEXT NOT NULL,
  contato_id TEXT NOT NULL,
  telefone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  waba_message_id TEXT,
  enviado_em TEXT
);

CREATE TABLE IF NOT EXISTS automacoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  nome TEXT NOT NULL,
  gatilho TEXT NOT NULL,
  condicao TEXT NOT NULL,
  resposta TEXT NOT NULL,
  transferir_humano INTEGER NOT NULL DEFAULT 1,
  atendente_destino TEXT NOT NULL DEFAULT 'Equipe',
  ativa INTEGER NOT NULL DEFAULT 1,
  ordem INTEGER NOT NULL DEFAULT 1,
  criada_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS respostas_rapidas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  atalho TEXT NOT NULL,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL,
  criada_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  evento_externo_id TEXT NOT NULL,
  tipo TEXT NOT NULL,
  origem TEXT NOT NULL DEFAULT 'Meta Cloud API',
  payload_json TEXT NOT NULL,
  status_http INTEGER NOT NULL DEFAULT 200,
  tentativas INTEGER NOT NULL DEFAULT 1,
  latencia_ms INTEGER NOT NULL DEFAULT 80,
  hora_label TEXT NOT NULL,
  processado_em TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS eventos (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  tipo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  payload_json TEXT NOT NULL DEFAULT '{}',
  criado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS configuracoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL UNIQUE,
  phone_number_id TEXT NOT NULL DEFAULT '',
  numero_conectado TEXT NOT NULL DEFAULT '',
  nome_exibicao TEXT NOT NULL DEFAULT '',
  verificado INTEGER NOT NULL DEFAULT 0,
  fora_horario_ativo INTEGER NOT NULL DEFAULT 0,
  fora_horario_inicio TEXT NOT NULL DEFAULT '08:00',
  fora_horario_fim TEXT NOT NULL DEFAULT '18:00',
  fora_horario_msg TEXT NOT NULL DEFAULT 'Olá! No momento estamos fora do horário de atendimento. Deixe sua mensagem e responderemos assim que possível.',
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  chave TEXT PRIMARY KEY,
  contagem INTEGER NOT NULL DEFAULT 0,
  janela_expira_em INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_conversas_usuario ON conversas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_mensagens_conversa ON mensagens(conversa_id);
CREATE INDEX IF NOT EXISTS idx_templates_usuario ON templates(usuario_id);
CREATE INDEX IF NOT EXISTS idx_campanhas_usuario ON campanhas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_usuario ON webhook_events(usuario_id);
