/** El espacio fino que no deja partir una cifra al final de la línea. */
const ESPACIO_FINO = '\u202F';

/**
 * Las cifras de la parte entera de un número, de tres en tres: «16 384». Las de cuatro van juntas, «4096». El punto no
 * separa nada, porque quien programa lo lee como la coma de los decimales.
 */
export const conMillares = (enteras: string): string =>
  enteras.length > 4 ? enteras.replace(/\B(?=(?:\d{3})+$)/gu, ESPACIO_FINO) : enteras;
