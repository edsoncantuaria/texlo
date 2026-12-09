export const CATEGORIAS_TEMPLATE = ['Utilidade', 'Marketing', 'Autenticação'] as const;
export type CategoriaTemplate = (typeof CATEGORIAS_TEMPLATE)[number];

export interface ValidacaoTemplateResultado {
  ok: boolean;
  erro?: string;
  campo?: 'nome' | 'categoria' | 'corpo';
  variaveis: number[];
}

export function extrairVariaveisTemplate(corpo: string): number[] {
  const matches = corpo.matchAll(/\{\{(\d+)\}\}/g);
  const nums: number[] = [];
  for (const m of matches) {
    const n = Number(m[1]);
    if (!nums.includes(n)) nums.push(n);
  }
  return nums.sort((a, b) => a - b);
}

export function validarTemplate(input: {
  nome: string;
  categoria: string;
  corpo: string;
}): ValidacaoTemplateResultado {
  const nome = input.nome.trim();
  const corpo = input.corpo.trim();

  if (!/^[a-z][a-z0-9_]{2,60}$/.test(nome)) {
    return {
      ok: false,
      campo: 'nome',
      erro: 'Use apenas letras minúsculas, números e underline (ex.: aviso_entrega_bairro).',
      variaveis: [],
    };
  }

  if (!CATEGORIAS_TEMPLATE.includes(input.categoria as CategoriaTemplate)) {
    return {
      ok: false,
      campo: 'categoria',
      erro: 'Selecione uma categoria Meta válida (Utilidade, Marketing ou Autenticação).',
      variaveis: [],
    };
  }

  if (corpo.length < 1 || corpo.length > 1024) {
    return {
      ok: false,
      campo: 'corpo',
      erro: 'O corpo do template deve ter entre 1 e 1024 caracteres.',
      variaveis: [],
    };
  }

  const variaveis = extrairVariaveisTemplate(corpo);
  for (let i = 0; i < variaveis.length; i += 1) {
    if (variaveis[i] !== i + 1) {
      return {
        ok: false,
        campo: 'corpo',
        erro: 'As variáveis precisam seguir sequência contínua a partir de {{1}} (ex.: {{1}}, {{2}}).',
        variaveis,
      };
    }
  }

  return { ok: true, variaveis };
}

export function preencherVariaveisTemplate(
  corpo: string,
  variaveis: string[],
): {
  ok: boolean;
  texto: string;
  erro?: string;
} {
  const esperadas = extrairVariaveisTemplate(corpo);
  if (variaveis.length < esperadas.length || variaveis.some((v) => !v.trim())) {
    return {
      ok: false,
      texto: corpo,
      erro: `Preencha todas as ${esperadas.length} variáveis do template antes de enviar.`,
    };
  }
  let texto = corpo;
  esperadas.forEach((n, idx) => {
    texto = texto.replaceAll(`{{${n}}}`, variaveis[idx]?.trim() ?? '');
  });
  return { ok: true, texto };
}

export function templateElegivelParaCampanha(status: string): boolean {
  return status === 'aprovado';
}
