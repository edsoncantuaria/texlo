export interface EstadoJanela {
  aberta: boolean;
  minutosRestantes: number;
  percentual: number;
  urgente: boolean;
  label: string;
}

const JANELA_TOTAL_MIN = 24 * 60;
const URGENTE_LIMITE_MIN = 270; // 4h30

export function calcularJanela24h(janelaExpiraEm: string, agora: Date = new Date()): EstadoJanela {
  const expiraMs = new Date(janelaExpiraEm).getTime();
  if (!Number.isFinite(expiraMs)) {
    return { aberta: false, minutosRestantes: 0, percentual: 0, urgente: true, label: '00h00' };
  }
  const diffMs = expiraMs - agora.getTime();
  if (diffMs <= 0) {
    return { aberta: false, minutosRestantes: 0, percentual: 0, urgente: true, label: '00h00' };
  }
  const minutosRestantes = Math.min(JANELA_TOTAL_MIN, Math.ceil(diffMs / 60_000));
  const percentual = Math.max(
    0,
    Math.min(100, Math.round((minutosRestantes / JANELA_TOTAL_MIN) * 100)),
  );
  const h = String(Math.floor(minutosRestantes / 60)).padStart(2, '0');
  const m = String(minutosRestantes % 60).padStart(2, '0');
  return {
    aberta: true,
    minutosRestantes,
    percentual,
    urgente: minutosRestantes <= URGENTE_LIMITE_MIN,
    label: `${h}h${m}`,
  };
}

export function novaJanela24h(agora: Date = new Date()): {
  janelaAbertaEm: string;
  janelaExpiraEm: string;
  janelaRestanteLabel: string;
  janelaPct: number;
  janelaUrgente: number;
} {
  const expira = new Date(agora.getTime() + JANELA_TOTAL_MIN * 60_000);
  return {
    janelaAbertaEm: agora.toISOString(),
    janelaExpiraEm: expira.toISOString(),
    janelaRestanteLabel: '24h00',
    janelaPct: 100,
    janelaUrgente: 0,
  };
}

export function validarEnvioNaJanela(
  tipo: 'texto' | 'template' | 'midia' | 'botoes' | 'lista' | 'nota',
  janelaExpiraEm: string,
  agora: Date = new Date(),
): { ok: boolean; erro?: string } {
  if (tipo === 'nota' || tipo === 'template') return { ok: true };
  const estado = calcularJanela24h(janelaExpiraEm, agora);
  if (!estado.aberta) {
    return {
      ok: false,
      erro: 'Janela de 24h encerrada. Envie um template aprovado pela Meta para retomar a conversa.',
    };
  }
  return { ok: true };
}
