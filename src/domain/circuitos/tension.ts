import { numeroEscrito } from '../texto/numeros.ts';

/** Una mesa escribe cientos de tensiones en cada paso y casi todas son las mismas. */
const escritas = new Map<number, string>();

/** «3,3 V», a partir de los milivoltios con los que cuentan los modelos. */
export function voltios(mv: number): string {
  const escrita = escritas.get(mv) ?? `${numeroEscrito(mv / 1000)} V`;
  escritas.set(mv, escrita);
  return escrita;
}
