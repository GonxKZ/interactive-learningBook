/**
 * Lo que ocupa la tinta de un letrero, que es bastante menos que su renglón. Con esto se sabe por dónde puede pasar una
 * línea sin comerse una letra.
 *
 * Las medidas salen de las tablas de las dos fuentes, en partes del tamaño de la letra, y se redondean hacia arriba.
 */
import type { Impreso } from '../montaje/montaje.ts';
import { LINEA_BASE, PARTE_DE_LETRA } from './letra.ts';

/** Lo que mide cada letra de la fuente de interfaz. Las que no están aquí son como la «a». */
const ANCHOS = new Map(
  (
    [
      [0.3, " ijlI|'.,:;!¡f/\\t·-"],
      [0.4, 'r[](){}*°ºª¹²³'],
      [0.5, 'zyvsxkc$"–_'],
      [0.6, 'TZSEVP+<>=^~×÷±−'],
      [0.66, 'YXBKARUCDHN&'],
      [0.72, 'wOQG'],
      [0.9, 'mMW%@…'],
    ] as const
  ).flatMap(([ancho, letras]) => Array.from(letras, (una) => [una, ancho] as const)),
);
const COMO_LA_A = 0.55;
/** En la de código miden todas lo mismo. */
const DE_CODIGO = 0.5;
/** Las flechas y los signos raros, que según el aparato salen de otra fuente. */
const RARO = 1;
const esRaro = (letra: string): boolean => letra > '\u2010' && !'–‘’“”…−'.includes(letra);

/** De la línea en la que se apoyan las letras a lo más alto y a lo más bajo a lo que llega alguna. */
const SUBE = { casiTodas: 0.75, lasAltas: 0.98 } as const;
const BAJA = { casiTodas: 0.015, conRabo: 0.22 } as const;
const ALTAS = /[()[\]{}|/\\$¹²³]|\p{Lu}\p{M}/u;
const CON_RABO = /[gjpqyQ()[\]{}|/\\$,;@_¡¿§µ]|\u0327/u;

export interface Tinta {
  readonly ancho: number;
  /** De la mitad del renglón a lo más alto. */
  readonly sube: number;
  /** De la mitad del renglón a lo más bajo. */
  readonly baja: number;
}

/** Lo que ocupa un texto, en veces su `cuerpo`. */
export function tintaDe(texto: string, letra: Impreso['letra'] = 'interfaz'): Tinta {
  const conTildesAparte = texto.normalize('NFD');
  const letras = Array.from(conTildesAparte.replace(/\p{M}/gu, ''));
  const mide = (una: string): number =>
    esRaro(una) ? RARO : letra === 'codigo' ? DE_CODIGO : (ANCHOS.get(una) ?? COMO_LA_A);
  return {
    ancho: letras.reduce((suma, una) => suma + mide(una), 0) * PARTE_DE_LETRA,
    sube: (ALTAS.test(conTildesAparte) ? SUBE.lasAltas : SUBE.casiTodas) * PARTE_DE_LETRA - LINEA_BASE,
    baja: (CON_RABO.test(conTildesAparte) ? BAJA.conRabo : BAJA.casiTodas) * PARTE_DE_LETRA + LINEA_BASE,
  };
}
