import type { MetricaDiariaItem } from '../types';

export interface ResumoMetricas {
  periodoId: 'dez09' | '7d' | '30d';
  periodoLabel: string;
  enviadas: number;
  entregues: number;
  lidas: number;
  respondidas: number;
  taxaEntrega: string;
  taxaLeitura: string;
  taxaResposta: string;
  yMax: number;
  yTicks: number[];
  diario: MetricaDiariaItem[];
}

export function fmtPctPtBr(num: number, den: number): string {
  if (!den) return '0,0%';
  return `${((num / den) * 100).toFixed(1).replace('.', ',')}%`;
}

/**
 * Calcula teto do eixo Y com folga visível acima do pico (ajuste #5 do Gemini Neon).
 * Nunca deixa a maior barra colada no topo.
 */
export function calcularTetoEixoY(valores: number[]): { yMax: number; yTicks: number[] } {
  const maxVal = Math.max(100, ...valores);
  const comFolga = maxVal * 1.18;
  const passo = comFolga > 2000 ? 500 : comFolga > 1000 ? 400 : 200;
  const yMax = Math.ceil(comFolga / passo) * passo;
  return {
    yMax,
    yTicks: [yMax, Math.round(yMax * 0.75), Math.round(yMax * 0.5), Math.round(yMax * 0.25), 0],
  };
}

export function agregarMetricas(
  diarioBase: MetricaDiariaItem[],
  periodo: 'dez09' | '7d' | '30d' = 'dez09',
): ResumoMetricas {
  let serie = diarioBase;
  let periodoLabel = '01 a 09 dez 2026';

  if (periodo === '7d') {
    serie = diarioBase.slice(-7);
    periodoLabel = 'Últimos 7 dias (03 a 09 dez 2026)';
  } else if (periodo === '30d') {
    periodoLabel = 'Últimos 30 dias (nov–dez 2026)';
  }

  const enviadas = serie.reduce((s, d) => s + d.enviadas, 0);
  const entregues = serie.reduce((s, d) => s + d.entregues, 0);
  const lidas = serie.reduce((s, d) => s + d.lidas, 0);
  const respondidas = serie.reduce((s, d) => s + d.respondidas, 0);
  const { yMax, yTicks } = calcularTetoEixoY(serie.map((d) => d.entregues));

  return {
    periodoId: periodo,
    periodoLabel,
    enviadas,
    entregues,
    lidas,
    respondidas,
    taxaEntrega: fmtPctPtBr(entregues, enviadas),
    taxaLeitura: fmtPctPtBr(lidas, entregues),
    taxaResposta: fmtPctPtBr(respondidas, lidas),
    yMax,
    yTicks,
    diario: serie,
  };
}

export function gerarCsvMetricas(diario: MetricaDiariaItem[]): string {
  const linhas = [
    'dia,enviadas,entregues,lidas,respondidas',
    ...diario.map((d) => `${d.dia},${d.enviadas},${d.entregues},${d.lidas},${d.respondidas}`),
  ];
  return `${linhas.join('\n')}\n`;
}

export interface MensagemParaPrevia {
  direcao: string;
  corpo: string;
  estado: string;
  horaLabel: string;
}

/**
 * Regra de ticks (portão Gemini):
 * - Prévia deriva da ÚLTIMA mensagem real (ignorando notas internas).
 * - Ticks e prefixo "Você:" aparecem SOMENTE quando a última mensagem é da equipe (direcao === 'saida').
 */
export function derivarPreviaConversa(lista: MensagemParaPrevia[]): {
  texto: string;
  hora: string;
  daEquipe: boolean;
  estadoTick: string | null;
} {
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const m = lista[i];
    if (m && m.direcao !== 'nota') {
      const daEquipe = m.direcao === 'saida';
      return {
        texto: m.corpo,
        hora: m.horaLabel,
        daEquipe,
        estadoTick: daEquipe ? m.estado : null,
      };
    }
  }
  return { texto: 'Sem mensagens', hora: '', daEquipe: false, estadoTick: null };
}
