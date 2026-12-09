export interface ContatoCandidato {
  id: string;
  nome: string;
  telefone: string;
  optIn: number;
}

export const CUSTO_UNITARIO_DEMO_BRL = 0.08;

export function filtrarContatosOptIn(lista: ContatoCandidato[]): ContatoCandidato[] {
  return lista.filter((c) => c.optIn === 1);
}

export function calcularCustoDemoCampanha(destinatarios: number): {
  destinatarios: number;
  custoCentavos: number;
  custoFormatado: string;
} {
  const qtd = Math.max(0, Math.floor(destinatarios));
  const custoCentavos = Math.round(qtd * CUSTO_UNITARIO_DEMO_BRL * 100);
  const reais = (custoCentavos / 100).toFixed(2).replace('.', ',');
  return {
    destinatarios: qtd,
    custoCentavos,
    custoFormatado: `R$ ${reais}`,
  };
}

export function validarAgendamentoCampanha(input: {
  nome: string;
  templateStatus: string;
  destinatariosOptIn: number;
  agendadaPara: string;
}): { ok: boolean; erro?: string } {
  if (!input.nome.trim() || input.nome.trim().length < 3) {
    return { ok: false, erro: 'Informe um nome de campanha com pelo menos 3 caracteres.' };
  }
  if (input.templateStatus !== 'aprovado') {
    return {
      ok: false,
      erro: 'Somente templates aprovados pela Meta podem ser usados em campanhas.',
    };
  }
  if (input.destinatariosOptIn <= 0) {
    return {
      ok: false,
      erro: 'A lista precisa ter pelo menos 1 contato com opt-in confirmado.',
    };
  }
  if (!input.agendadaPara.trim()) {
    return { ok: false, erro: 'Informe a data e hora do disparo.' };
  }
  return { ok: true };
}
