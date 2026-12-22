/** Cómo se escriben los números y las listas en los textos de la caja. */
import type { Caja, Sentido } from './caja.ts';
import { estaDentro } from './caja.ts';

/** «+1», «−1». */
export const conSigno = (v: Sentido): string => (v === 1 ? '+1' : '−1');

/** «10», «−1». */
export const escribirNumero = (numero: number): string => (numero < 0 ? `−${-numero}` : String(numero));

/** «160 000», con un espacio estrecho que no se parte. */
export const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replace(/\B(?=(?:\d{3})+$)/gu, '\u202f');

/** «9 + 1 = 10», la cuenta que hace una partícula para saber adónde va. */
export const escribirCuenta = (x: number, v: Sentido): string =>
  `${escribirNumero(x)} ${v === 1 ? '+' : '−'} 1 = ${escribirNumero(x + v)}`;

/** «A», «A y B», «A, B y C». */
export const enumerar = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

export const haciaDonde = (v: Sentido): string => (v === 1 ? 'la derecha' : 'la izquierda');

/** «de la 0 a la 9». */
export const casillasDe = ({ ancho }: Caja): string => `de la 0 a la ${ancho - 1}`;

export const seSaldria = (x: number, v: Sentido, { ancho }: Caja): boolean => !estaDentro(x + v, ancho);
