export interface ContatoCandidato {
  id: string;
  nome: string;
  telefone: string;
  optIn: number;
}

export function filtrarContatosOptIn(lista: ContatoCandidato[]): ContatoCandidato[] {
  return lista.filter((c) => c.optIn === 1);
}

/**
 * Interpreta "dd/mm/aaaa hh:mm" (horário de Brasília, UTC-3) ou ISO 8601.
 * Retorna null quando o texto não é uma data válida.
 */
export function interpretarAgendamento(texto: string): Date | null {
  const t = texto.trim();
  const br = t.match(/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})$/);
  if (br) {
    const [, dd, mm, aaaa, hh, min] = br.map(Number) as number[];
    const data = new Date(Date.UTC(aaaa!, mm! - 1, dd!, hh! + 3, min!));
    const confere =
      data.getUTCDate() === dd && data.getUTCMonth() === mm! - 1 && hh! < 24 && min! < 60;
    return confere ? data : null;
  }
  if (!/^\d{4}-\d{2}-\d{2}T/.test(t)) return null;
  const iso = new Date(t);
  return Number.isNaN(iso.getTime()) ? null : iso;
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
  if (!interpretarAgendamento(input.agendadaPara)) {
    return { ok: false, erro: 'Informe a data e hora do disparo no formato dd/mm/aaaa hh:mm.' };
  }
  return { ok: true };
}
