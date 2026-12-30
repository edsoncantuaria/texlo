import type { Chave } from '../i18n';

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
}): { ok: boolean; erro?: Chave } {
  if (!input.nome.trim() || input.nome.trim().length < 3) {
    return { ok: false, erro: 'api.camp_nome' };
  }
  if (input.templateStatus !== 'aprovado') return { ok: false, erro: 'api.camp_tpl' };
  if (input.destinatariosOptIn <= 0) return { ok: false, erro: 'api.camp_optin' };
  if (!interpretarAgendamento(input.agendadaPara)) return { ok: false, erro: 'api.camp_data' };
  return { ok: true };
}
