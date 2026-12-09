import { describe, expect, it } from 'vitest';
import seedData from '../../scripts/seed-data.json';
import { hashPassword, isValidEmail, verifyPassword } from '../../src/auth';
import { avaliarMensagemAutomacao, estaDentroDoExpediente } from '../../src/whatsapp/automacoes';
import {
  calcularCustoDemoCampanha,
  filtrarContatosOptIn,
  validarAgendamentoCampanha,
} from '../../src/whatsapp/campanhas';
import { avaliarGuardAmbiente } from '../../src/whatsapp/guard';
import { calcularJanela24h, validarEnvioNaJanela } from '../../src/whatsapp/janela';
import {
  agregarMetricas,
  calcularTetoEixoY,
  derivarPreviaConversa,
  gerarCsvMetricas,
} from '../../src/whatsapp/metricas';
import {
  preencherVariaveisTemplate,
  templateElegivelParaCampanha,
  validarTemplate,
} from '../../src/whatsapp/templates';
import { assinarHmacSha256, verificarAssinaturaWebhook } from '../../src/whatsapp/webhook';

describe('Guard de ambiente (sandbox obrigatório)', () => {
  it('recusa produção e APP_ENV ausente; permite apenas APP_ENV=test + modo teste', () => {
    expect(avaliarGuardAmbiente({ APP_ENV: 'production' }).allowed).toBe(false);
    expect(avaliarGuardAmbiente({ APP_ENV: '' }).allowed).toBe(false);
    expect(avaliarGuardAmbiente({ APP_ENV: 'test', WHATSAPP_MODE: 'production' }).allowed).toBe(
      false,
    );
    expect(avaliarGuardAmbiente({ APP_ENV: 'test' }, 'producao').allowed).toBe(false);
    expect(avaliarGuardAmbiente({ APP_ENV: 'test', WHATSAPP_MODE: 'test' }, 'teste').allowed).toBe(
      true,
    );
  });
});

describe('Webhook — verificação HMAC-SHA256 e timestamp', () => {
  it('valida assinatura correta, rejeita inválida, sem segredo e timestamp expirado', async () => {
    const payload = JSON.stringify({ event: 'messages.status', status: 'read' });
    const segredo = 'whsec_exemplo_teste_123';
    const sigValida = await assinarHmacSha256(payload, segredo);
    const agoraMs = 1_700_000_000_000;
    const tsValido = String(Math.floor(agoraMs / 1000));
    const tsAntigo = String(Math.floor(agoraMs / 1000) - 600);

    expect(
      (
        await verificarAssinaturaWebhook({
          payloadBruto: payload,
          assinaturaHeader: sigValida,
          segredo,
          timestampHeader: tsValido,
          agoraMs,
        })
      ).ok,
    ).toBe(true);

    expect(
      (
        await verificarAssinaturaWebhook({
          payloadBruto: payload,
          assinaturaHeader:
            'sha256=0000000000000000000000000000000000000000000000000000000000000000',
          segredo,
        })
      ).ok,
    ).toBe(false);

    expect(
      (
        await verificarAssinaturaWebhook({
          payloadBruto: payload,
          assinaturaHeader: null,
          segredo: null,
          isSimuladorLocal: false,
        })
      ).ok,
    ).toBe(false);

    expect(
      (
        await verificarAssinaturaWebhook({
          payloadBruto: payload,
          assinaturaHeader: null,
          segredo: null,
          isSimuladorLocal: true,
        })
      ).ok,
    ).toBe(true);

    expect(
      (
        await verificarAssinaturaWebhook({
          payloadBruto: payload,
          assinaturaHeader: sigValida,
          segredo,
          timestampHeader: tsAntigo,
          agoraMs,
        })
      ).ok,
    ).toBe(false);
  });
});

describe('Janela de 24h', () => {
  it('trata aberta, fechada, borda exata e bloqueia texto livre fora da janela', () => {
    const agora = new Date('2026-12-09T17:00:00Z');
    const aberta = new Date(agora.getTime() + 4 * 60 * 60_000 + 12 * 60_000).toISOString();
    const bordaExata = agora.toISOString();
    const fechada = new Date(agora.getTime() - 1000).toISOString();

    const stAberta = calcularJanela24h(aberta, agora);
    expect(stAberta.aberta).toBe(true);
    expect(stAberta.label).toBe('04h12');
    expect(stAberta.urgente).toBe(true);

    expect(calcularJanela24h(bordaExata, agora).aberta).toBe(false);
    expect(calcularJanela24h(fechada, agora).aberta).toBe(false);

    expect(validarEnvioNaJanela('texto', aberta, agora).ok).toBe(true);
    expect(validarEnvioNaJanela('texto', fechada, agora).ok).toBe(false);
    expect(validarEnvioNaJanela('template', fechada, agora).ok).toBe(true);
    expect(validarEnvioNaJanela('nota', fechada, agora).ok).toBe(true);
  });
});

describe('Templates da Meta', () => {
  it('valida nome snake_case, sequência de variáveis e elegibilidade em campanha', () => {
    expect(
      validarTemplate({
        nome: 'aviso_entrega',
        categoria: 'Utilidade',
        corpo: 'Olá {{1}}, pedido #{{2}} saiu.',
      }).ok,
    ).toBe(true);

    expect(
      validarTemplate({ nome: 'Nome Invalido', categoria: 'Utilidade', corpo: 'Oi {{1}}' }).ok,
    ).toBe(false);

    expect(
      validarTemplate({ nome: 'seq_quebrada', categoria: 'Utilidade', corpo: 'Oi {{2}}!' }).ok,
    ).toBe(false);

    const preench = preencherVariaveisTemplate('Olá {{1}}, pedido #{{2}}.', ['Ana', '1842']);
    expect(preench.ok).toBe(true);
    expect(preench.texto).toBe('Olá Ana, pedido #1842.');

    expect(preencherVariaveisTemplate('Olá {{1}}', ['']).ok).toBe(false);
    expect(templateElegivelParaCampanha('aprovado')).toBe(true);
    expect(templateElegivelParaCampanha('pendente')).toBe(false);
    expect(templateElegivelParaCampanha('rejeitado')).toBe(false);
  });
});

describe('Campanhas e opt-in obrigatório', () => {
  it('filtra contatos sem opt-in e valida agendamento', () => {
    const contatos = [
      { id: '1', nome: 'Ana', telefone: '+5511999990001', optIn: 1 },
      { id: '2', nome: 'Diego', telefone: '+5511999990002', optIn: 0 },
      { id: '3', nome: 'Carlos', telefone: '+5511999990003', optIn: 1 },
    ];
    const elegiveis = filtrarContatosOptIn(contatos);
    expect(elegiveis).toHaveLength(2);
    expect(elegiveis.some((c) => c.id === '2')).toBe(false);

    expect(calcularCustoDemoCampanha(320).custoFormatado).toBe('R$ 25,60');
    expect(
      validarAgendamentoCampanha({
        nome: 'Promo',
        templateStatus: 'pendente',
        destinatariosOptIn: 10,
        agendadaPara: '12/12/2026 17:30',
      }).ok,
    ).toBe(false);
    expect(
      validarAgendamentoCampanha({
        nome: 'Promo',
        templateStatus: 'aprovado',
        destinatariosOptIn: 0,
        agendadaPara: '12/12/2026 17:30',
      }).ok,
    ).toBe(false);
  });
});

describe('Motor de automações e fora de horário', () => {
  const regras = [
    {
      id: 'aut-1',
      nome: 'Triagem',
      gatilho: 'pedido|cardápio',
      condicao: 'Janela aberta',
      resposta: 'Qual sabor você gostaria?',
      transferirHumano: true,
      atendenteDestino: 'Rafael Souza',
      ativa: true,
      ordem: 1,
    },
  ];
  const fora = {
    ativo: true,
    inicio: '17:00',
    fim: '23:30',
    mensagem: 'Atendemos das 17h às 23h30.',
  };

  it('responde fora de horário, casa gatilho e preserva contexto na transferência', () => {
    expect(estaDentroDoExpediente('18:30', '17:00', '23:30')).toBe(true);
    expect(estaDentroDoExpediente('10:00', '17:00', '23:30')).toBe(false);

    const resFora = avaliarMensagemAutomacao({
      textoEntrada: 'Quero fazer um pedido',
      horaAtualHHMM: '10:15',
      foraHorario: fora,
      regras,
    });
    expect(resFora.acionada).toBe(true);
    expect(resFora.tipo).toBe('fora_horario');

    const resGatilho = avaliarMensagemAutomacao({
      textoEntrada: 'Quero ver o cardápio',
      horaAtualHHMM: '19:00',
      foraHorario: fora,
      regras,
    });
    expect(resGatilho.acionada).toBe(true);
    expect(resGatilho.tipo).toBe('regra');
    expect(resGatilho.transferirHumano).toBe(true);
    expect(resGatilho.atendenteDestino).toBe('Rafael Souza');
    expect(resGatilho.novoStatusConversa).toBe('aguardando');
  });
});

describe('Regra de ticks no Inbox e Métricas conferidas', () => {
  it('exibe ticks somente quando última mensagem real é da equipe (ignora nota)', () => {
    const prevCliente = derivarPreviaConversa([
      { direcao: 'saida', corpo: 'Confirmado', estado: 'lida', horaLabel: '16:53' },
      { direcao: 'entrada', corpo: 'Já saiu?', estado: 'lida', horaLabel: '17:14' },
      { direcao: 'nota', corpo: 'Nota interna', estado: 'lida', horaLabel: '17:15' },
    ]);
    expect(prevCliente.daEquipe).toBe(false);
    expect(prevCliente.estadoTick).toBeNull();
    expect(prevCliente.texto).toBe('Já saiu?');

    const prevEquipe = derivarPreviaConversa([
      { direcao: 'entrada', corpo: 'Aceita VR?', estado: 'lida', horaLabel: '16:58' },
      { direcao: 'saida', corpo: 'Aceitamos sim!', estado: 'entregue', horaLabel: '17:00' },
    ]);
    expect(prevEquipe.daEquipe).toBe(true);
    expect(prevEquipe.estadoTick).toBe('entregue');
  });

  it('confere somas diárias com os totais 12.480/12.231/9.847/6.214 e teto Y com folga', () => {
    const resumo = agregarMetricas(seedData.metricasDiarias, 'dez09');
    expect(resumo.enviadas).toBe(12480);
    expect(resumo.entregues).toBe(12231);
    expect(resumo.lidas).toBe(9847);
    expect(resumo.respondidas).toBe(6214);
    expect(resumo.taxaEntrega).toBe('98,0%');
    expect(resumo.taxaLeitura).toBe('80,5%');
    expect(resumo.taxaResposta).toBe('63,1%');

    const somaAtendentes = seedData.atendentes.reduce((s, a) => s + a.respondidas, 0);
    expect(somaAtendentes).toBe(6214);

    const { yMax } = calcularTetoEixoY(seedData.metricasDiarias.map((d) => d.entregues));
    expect(yMax).toBeGreaterThan(1588);

    const csv = gerarCsvMetricas(resumo.diario);
    expect(csv.split('\n')[0]).toBe('dia,enviadas,entregues,lidas,respondidas');
    expect(csv).toContain('05/12,1620,1588,1281,812');
  });
});

describe('Auth PBKDF2-SHA256', () => {
  it('gera hash e valida senha corretamente', async () => {
    const hash = await hashPassword('visto-teste-123');
    expect(hash.startsWith('pbkdf2_sha256$100000$')).toBe(true);
    expect(await verifyPassword('visto-teste-123', hash)).toBe(true);
    expect(await verifyPassword('senha-errada', hash)).toBe(false);
    expect(isValidEmail('mariana@fornoalto.exemplo')).toBe(true);
    expect(isValidEmail('invalido')).toBe(false);
  });
});
