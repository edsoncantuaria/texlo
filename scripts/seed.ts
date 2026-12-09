import { execFileSync } from 'node:child_process';
import { unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEMO_USUARIO_ID, hashPassword } from '../src/auth';
import seedData from './seed-data.json';

function sqlStr(value: string | null | undefined): string {
  if (value === null || value === undefined) return 'NULL';
  return `'${value.replace(/'/g, "''")}'`;
}

function parseMinutos(label: string): number {
  const m = label.match(/(\d+)h(\d+)/);
  if (!m) return 720;
  return Number(m[1]) * 60 + Number(m[2]);
}

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') {
    process.stderr.write('Seed recusado em APP_ENV=production.\n');
    process.exit(1);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const senhaHash = await hashPassword('visto-demo');

  const statements: string[] = [
    'DELETE FROM rate_limits;',
    'DELETE FROM eventos;',
    'DELETE FROM metricas_diarias;',
    'DELETE FROM webhook_events;',
    'DELETE FROM respostas_rapidas;',
    'DELETE FROM automacoes;',
    'DELETE FROM campanha_destinatarios;',
    'DELETE FROM campanhas;',
    'DELETE FROM templates;',
    'DELETE FROM mensagens;',
    'DELETE FROM conversas;',
    'DELETE FROM contatos;',
    'DELETE FROM configuracoes;',
    'DELETE FROM tokens_reset;',
    'DELETE FROM sessoes;',
    'DELETE FROM usuarios;',
  ];

  statements.push(
    `INSERT INTO usuarios (id, nome, email, senha_hash, cargo, iniciais, empresa_nome, empresa_desde, plano_nome, is_demo, criado_em) VALUES (${sqlStr(DEMO_USUARIO_ID)}, 'Mariana Lopes', 'mariana@fornoalto.exemplo', ${sqlStr(senhaHash)}, 'Administradora', 'ML', 'Pizzaria Forno Alto', '14/03/2026', 'Pro (demo)', 1, '2026-03-14T10:00:00-03:00');`,
  );

  statements.push(
    `INSERT INTO configuracoes (id, usuario_id, atualizado_em) VALUES ('cfg_forno_alto', ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(nowIso)});`,
  );

  for (const c of seedData.conversas) {
    const minsRestantes = parseMinutos(c.janelaRestante);
    const expira = new Date(now.getTime() + minsRestantes * 60_000);
    const aberta = new Date(expira.getTime() - 24 * 60 * 60_000);

    statements.push(
      `INSERT INTO contatos (id, usuario_id, nome, iniciais, telefone, opt_in, tags_json, notas_json, atendente, criado_em) VALUES (${sqlStr(c.contatoId)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(c.contato)}, ${sqlStr(c.iniciais)}, ${sqlStr(c.telefone)}, ${c.optIn}, ${sqlStr(JSON.stringify(c.tags))}, ${sqlStr(JSON.stringify(c.notas))}, ${sqlStr(c.atendente)}, ${sqlStr(nowIso)});`,
    );

    statements.push(
      `INSERT INTO conversas (id, usuario_id, contato_id, status, atendente, janela_aberta_em, janela_expira_em, janela_restante_label, janela_pct, janela_urgente, atualizada_em) VALUES (${sqlStr(c.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(c.contatoId)}, ${sqlStr(c.status)}, ${sqlStr(c.atendente)}, ${sqlStr(aberta.toISOString())}, ${sqlStr(expira.toISOString())}, ${sqlStr(c.janelaRestante)}, ${c.janelaPct}, ${c.janelaUrgente}, ${sqlStr(nowIso)});`,
    );

    c.mensagens.forEach((m, idx) => {
      const msgId = `msg_${c.id}_${idx + 1}`;
      const direcao = m.de === 'cliente' ? 'entrada' : 'saida';
      const tipo = 'tipo' in m && typeof m.tipo === 'string' ? m.tipo : 'texto';
      const meta: Record<string, unknown> = {};
      if ('botoes' in m && m.botoes) meta.botoes = m.botoes;
      if ('midia' in m && m.midia) meta.midia = m.midia;
      const estado = 'estado' in m && typeof m.estado === 'string' ? m.estado : 'lida';
      const wabaId = `wamid.exemplo.${c.id}.${idx + 1}`;
      const criada = new Date(now.getTime() - (100 - idx) * 60_000).toISOString();

      statements.push(
        `INSERT INTO mensagens (id, conversa_id, usuario_id, direcao, tipo, corpo, meta_json, estado, waba_message_id, hora_label, modo_teste, criada_em) VALUES (${sqlStr(msgId)}, ${sqlStr(c.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(direcao)}, ${sqlStr(tipo)}, ${sqlStr(m.texto)}, ${sqlStr(JSON.stringify(meta))}, ${sqlStr(estado)}, ${sqlStr(wabaId)}, ${sqlStr(m.hora)}, 0, ${sqlStr(criada)});`,
      );
    });
  }

  for (const t of seedData.templates) {
    statements.push(
      `INSERT INTO templates (id, usuario_id, nome, categoria, idioma, status, corpo, exemplos_json, motivo_rejeicao, atualizado_label, criado_em) VALUES (${sqlStr(t.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(t.nome)}, ${sqlStr(t.categoria)}, ${sqlStr(t.idioma)}, ${sqlStr(t.status)}, ${sqlStr(t.corpo)}, ${sqlStr(JSON.stringify(t.exemplos))}, ${sqlStr('motivo' in t ? t.motivo : null)}, ${sqlStr(t.atualizado)}, ${sqlStr(nowIso)});`,
    );
  }

  for (const camp of seedData.campanhas) {
    statements.push(
      `INSERT INTO campanhas (id, usuario_id, nome, template_nome, lista_nome, status, agendada_para, destinatarios_qtd, enviadas, entregues, lidas, respondidas, criada_em) VALUES (${sqlStr(camp.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(camp.nome)}, ${sqlStr(camp.template)}, ${sqlStr(camp.lista)}, ${sqlStr(camp.status)}, ${sqlStr(camp.data)}, ${camp.enviadas}, ${camp.enviadas}, ${camp.entregues}, ${camp.lidas}, ${camp.respondidas}, ${sqlStr(nowIso)});`,
    );
  }

  for (const aut of seedData.automacoes) {
    statements.push(
      `INSERT INTO automacoes (id, usuario_id, nome, gatilho, condicao, resposta, transferir_humano, atendente_destino, ativa, ordem, criada_em) VALUES (${sqlStr(aut.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(aut.nome)}, ${sqlStr(aut.gatilho)}, ${sqlStr(aut.condicao)}, ${sqlStr(aut.resposta)}, ${aut.transferirHumano}, ${sqlStr(aut.atendenteDestino)}, ${aut.ativa}, ${aut.ordem}, ${sqlStr(nowIso)});`,
    );
  }

  for (const rr of seedData.respostasRapidas) {
    statements.push(
      `INSERT INTO respostas_rapidas (id, usuario_id, atalho, titulo, texto, criada_em) VALUES (${sqlStr(rr.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(rr.atalho)}, ${sqlStr(rr.titulo)}, ${sqlStr(rr.texto)}, ${sqlStr(nowIso)});`,
    );
  }

  for (const w of seedData.webhookEventos) {
    const idemp = `seed:${w.id}`;
    statements.push(
      `INSERT INTO webhook_events (id, usuario_id, evento_externo_id, tipo, origem, payload_json, status_http, tentativas, latencia_ms, hora_label, processado_em, idempotency_key, criado_em) VALUES (${sqlStr(w.id)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(w.id)}, ${sqlStr(w.tipo)}, ${sqlStr(w.origem)}, ${sqlStr(JSON.stringify(w.payload))}, ${w.status}, 1, ${w.latenciaMs}, ${sqlStr(w.hora)}, ${sqlStr(nowIso)}, ${sqlStr(idemp)}, ${sqlStr(nowIso)});`,
    );
  }

  seedData.metricasDiarias.forEach((m, idx) => {
    statements.push(
      `INSERT INTO metricas_diarias (id, usuario_id, dia_label, data_iso, enviadas, entregues, lidas, respondidas) VALUES (${sqlStr(`met_${idx + 1}`)}, ${sqlStr(DEMO_USUARIO_ID)}, ${sqlStr(m.dia)}, ${sqlStr(m.dataIso)}, ${m.enviadas}, ${m.entregues}, ${m.lidas}, ${m.respondidas});`,
    );
  });

  const tmpSql = join(process.cwd(), '.seed-local.sql');
  writeFileSync(tmpSql, `${statements.join('\n')}\n`, 'utf-8');
  try {
    execFileSync('npx', ['wrangler', 'd1', 'execute', 'visto-db', '--local', '--file', tmpSql], {
      stdio: 'inherit',
    });
  } finally {
    unlinkSync(tmpSql);
  }
  process.stdout.write('Seed local concluído (Pizzaria Forno Alto — dados de demonstração).\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
