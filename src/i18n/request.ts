import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { criarTradutor, ehLocale, LOCALE_PADRAO, type Tradutor } from '.';

const COOKIE = 'texlo_lang';

/** `?lang=` troca o idioma e grava o cookie; sem escolha, o padrão é inglês. */
export function tradutorDe(c: Context): Tradutor {
  const pedido = c.req.query('lang');
  if (ehLocale(pedido)) {
    setCookie(c, COOKIE, pedido, { path: '/', sameSite: 'Lax', maxAge: 365 * 86_400 });
    return criarTradutor(pedido);
  }
  const salvo = getCookie(c, COOKIE);
  return criarTradutor(ehLocale(salvo) ? salvo : LOCALE_PADRAO);
}
