import type { MetricaDiariaItem } from '../types';

export interface MensagemParaMetrica {
  conversaId: string;
  direcao: string;
  estado: string;
  criadaEm: string;
}

function rotuloDia(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/**
 * Série diária (UTC) dos últimos `dias` dias a partir do estado real das mensagens.
 * "Respondida" é a mensagem lida cuja próxima mensagem na conversa veio do cliente,
 * contada no dia do envio; assim a taxa de resposta nunca passa de 100% das lidas.
 */
export function serieDiariaDeMensagens(
  mensagens: MensagemParaMetrica[],
  dias: number,
  hoje: Date = new Date(),
): MetricaDiariaItem[] {
  const serie: MetricaDiariaItem[] = [];
  for (let i = dias - 1; i >= 0; i -= 1) {
    const dataIso = new Date(hoje.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    serie.push({
      dia: rotuloDia(dataIso),
      dataIso,
      enviadas: 0,
      entregues: 0,
      lidas: 0,
      respondidas: 0,
    });
  }
  const porDia = new Map(serie.map((d) => [d.dataIso, d]));
  const ultimaSaidaLida = new Map<string, string>();
  const ordenadas = [...mensagens].sort((a, b) => a.criadaEm.localeCompare(b.criadaEm));
  for (const m of ordenadas) {
    if (m.direcao === 'nota') continue;
    if (m.direcao === 'entrada') {
      const enviadaEm = ultimaSaidaLida.get(m.conversaId);
      const dia = enviadaEm ? porDia.get(enviadaEm) : undefined;
      if (dia) dia.respondidas += 1;
      ultimaSaidaLida.delete(m.conversaId);
      continue;
    }
    ultimaSaidaLida.delete(m.conversaId);
    const dia = porDia.get(m.criadaEm.slice(0, 10));
    if (!dia || m.estado === 'falha') continue;
    dia.enviadas += 1;
    if (m.estado === 'entregue' || m.estado === 'lida') dia.entregues += 1;
    if (m.estado === 'lida') {
      dia.lidas += 1;
      ultimaSaidaLida.set(m.conversaId, m.criadaEm.slice(0, 10));
    }
  }
  return serie;
}
