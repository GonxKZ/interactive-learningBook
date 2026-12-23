/**
 * Un entero como patrón de bits y como número, con signo y sin él.
 *
 * Un patrón es siempre un número de 0 a 2ⁿ − 1. Las cuentas se hacen con divisiones y potencias, porque
 * los operadores de bits de JavaScript trabajan con enteros de 32 bits con signo y darían negativos.
 */
export const ANCHURAS = [4, 8, 16, 32] as const;
export type Anchura = (typeof ANCHURAS)[number];
export type Bit = 0 | 1;

/** Cuántos patrones distintos hay con estos bits. */
export const casos = (anchura: number): number => 2 ** anchura;

/** El bit de un lugar, contando desde 0 por la derecha. */
export function bitDe(patron: number, lugar: number): Bit {
  return Math.floor(patron / 2 ** lugar) % 2 === 1 ? 1 : 0;
}

export function cambiarBit(patron: number, lugar: number): number {
  return bitDe(patron, lugar) === 1 ? patron - 2 ** lugar : patron + 2 ** lugar;
}

/** El número que dicen los bits. Con signo, si el de la izquierda es 1 se restan 2ⁿ. */
export function leer(patron: number, anchura: Anchura, conSigno: boolean): number {
  return conSigno && bitDe(patron, anchura - 1) === 1 ? patron - casos(anchura) : patron;
}

/** Los bits de un número, o `null` si no cabe ni con signo ni sin él. */
export function aPatron(numero: number, anchura: Anchura): number | null {
  if (!Number.isInteger(numero) || numero < -casos(anchura - 1) || numero >= casos(anchura)) return null;
  return numero < 0 ? numero + casos(anchura) : numero;
}

/** Ensancha copiando el signo o poniendo ceros, o estrecha tirando los bits altos. */
export function cambiarAnchura(patron: number, de: Anchura, a: Anchura, conSigno: boolean): number {
  return ((leer(patron, de, conSigno) % casos(a)) + casos(a)) % casos(a);
}

/** Un entero escrito a mano: «77», «−5», «245 087» o «0x3bd5f». `null` si no es ninguna de esas cosas. */
export function leerEntero(escrito: string): number | null {
  const junto = escrito.replace(/\s/gu, '').replace('−', '-').toLowerCase();
  return /^(?:-?\d{1,12}|0x[\da-f]{1,8})$/u.test(junto) ? Number(junto) : null;
}

export const cifraHexadecimal = (valor: number): string => valor.toString(16);

/** Todos los bits, por grupos de cuatro: `0100 1101`. */
export function enBinario(patron: number, anchura: Anchura): string {
  return patron
    .toString(2)
    .padStart(anchura, '0')
    .replace(/(?<=\d)(?=(?:\d{4})+$)/gu, ' ');
}

export function enHexadecimal(patron: number, anchura: Anchura): string {
  return `0x${patron.toString(16).padStart(anchura / 4, '0')}`;
}

/** Un número como se escribe en el texto del libro: «−2 147 483 648», con espacios que no se parten. */
export function enDecimal(numero: number): string {
  const cifras = String(Math.abs(numero));
  const separadas = cifras.length < 5 ? cifras : cifras.replace(/(?<=\d)(?=(?:\d{3})+$)/gu, '\u202F');
  return numero < 0 ? `−${separadas}` : separadas;
}
