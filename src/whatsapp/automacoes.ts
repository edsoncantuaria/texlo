export interface RegraAutomacao {
  id: string;
  nome: string;
  gatilho: string;
  condicao: string;
  resposta: string;
  transferirHumano: boolean;
  atendenteDestino: string;
  ativa: boolean;
  ordem: number;
}

export interface ConfigForaHorario {
  ativo: boolean;
  inicio: string; // HH:MM
  fim: string; // HH:MM
  mensagem: string;
}

export interface ResultadoAutomacao {
  acionada: boolean;
  tipo: 'nenhuma' | 'fora_horario' | 'regra';
  regraId?: string;
  regraNome?: string;
  respostaTexto?: string;
  transferirHumano: boolean;
  atendenteDestino?: string;
  novoStatusConversa?: 'aguardando' | 'aberta';
}

export function parseHoraParaMinutos(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function estaDentroDoExpediente(
  horaAtualHHMM: string,
  inicio: string,
  fim: string,
): boolean {
  const cur = parseHoraParaMinutos(horaAtualHHMM);
  const ini = parseHoraParaMinutos(inicio);
  const end = parseHoraParaMinutos(fim);
  if (cur === null || ini === null || end === null) return true;
  if (ini <= end) {
    return cur >= ini && cur <= end;
  }
  return cur >= ini || cur <= end;
}

export function avaliarMensagemAutomacao(input: {
  textoEntrada: string;
  horaAtualHHMM: string;
  foraHorario: ConfigForaHorario;
  regras: RegraAutomacao[];
}): ResultadoAutomacao {
  if (
    input.foraHorario.ativo &&
    !estaDentroDoExpediente(input.horaAtualHHMM, input.foraHorario.inicio, input.foraHorario.fim)
  ) {
    return {
      acionada: true,
      tipo: 'fora_horario',
      respostaTexto: input.foraHorario.mensagem,
      transferirHumano: false,
      novoStatusConversa: 'aguardando',
    };
  }

  const textoNorm = input.textoEntrada.toLowerCase();
  const ordenadas = [...input.regras].filter((r) => r.ativa).sort((a, b) => a.ordem - b.ordem);

  for (const regra of ordenadas) {
    const termos = regra.gatilho
      .split('|')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const casou = termos.some((termo) => textoNorm.includes(termo));
    if (casou) {
      return {
        acionada: true,
        tipo: 'regra',
        regraId: regra.id,
        regraNome: regra.nome,
        respostaTexto: regra.resposta,
        transferirHumano: regra.transferirHumano,
        atendenteDestino: regra.transferirHumano ? regra.atendenteDestino : undefined,
        novoStatusConversa: regra.transferirHumano ? 'aguardando' : 'aberta',
      };
    }
  }

  return { acionada: false, tipo: 'nenhuma', transferirHumano: false };
}
