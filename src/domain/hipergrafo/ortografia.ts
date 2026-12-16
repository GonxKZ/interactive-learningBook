/**
 * El invariante de la ortografía del grafo (ADR 0003).
 *
 * El grafo original está escrito sin tildes. Una corrección solo puede poner tildes, eñes, diéresis y
 * signos de apertura: si al quitárselos no sale exactamente el original, ha cambiado el contenido.
 */

const MARCA_COMBINANTE = /\p{M}/gu;
const SIGNO_DE_APERTURA = /[¿¡]/gu;
const MARGEN = 10;

/**
 * El texto sin nada de lo que una corrección puede añadir. Separa cada letra de sus marcas (NFD),
 * quita todas las marcas y los signos de apertura, y vuelve a la forma compuesta (NFC).
 */
export function esqueleto(texto: string): string {
  return texto.normalize('NFD').replace(MARCA_COMBINANTE, '').replace(SIGNO_DE_APERTURA, '').normalize('NFC');
}

export function respetaElOriginal(original: string, corregido: string): boolean {
  return esqueleto(original) === esqueleto(corregido);
}

export interface Diferencia {
  readonly original: string;
  readonly corregido: string;
}

/** Los dos esqueletos alrededor del primer carácter distinto, o null si coinciden. */
export function dondeDifieren(original: string, corregido: string): Diferencia | null {
  const a = esqueleto(original);
  const b = esqueleto(corregido);
  if (a === b) return null;
  // Como son distintos, en algún índice difieren o uno se acaba (y undefined no es igual a un carácter).
  let i = 0;
  while (a[i] === b[i]) i += 1;
  const desde = Math.max(0, i - MARGEN);
  return { original: a.slice(desde, i + MARGEN), corregido: b.slice(desde, i + MARGEN) };
}
