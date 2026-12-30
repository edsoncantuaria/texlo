import en from './en.json';
import es from './es.json';
import ptBR from './pt-BR.json';

export const LOCALES = ['en', 'pt-BR', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export type Chave = keyof typeof en;
export type Params = Record<string, string | number>;

export const LOCALE_PADRAO: Locale = 'en';

/** O tipo exige que todo idioma tenha todas as chaves do inglês. */
export const DICIONARIOS: Record<Locale, Record<Chave, string>> = { en, 'pt-BR': ptBR, es };

export interface Tradutor {
  (chave: Chave, params?: Params): string;
  locale: Locale;
}

export function ehLocale(valor: unknown): valor is Locale {
  return LOCALES.includes(valor as Locale);
}

export function criarTradutor(locale: Locale): Tradutor {
  const dic = DICIONARIOS[locale];
  const t = (chave: Chave, params: Params = {}): string =>
    dic[chave].replace(/\{(\w+)\}/g, (todo, nome: string) => String(params[nome] ?? todo));
  return Object.assign(t, { locale });
}
