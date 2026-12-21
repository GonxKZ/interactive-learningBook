/**
 * Frases y palabras de un texto ya tapado (véase `lectura.ts`). Basta con acertar en la prosa corriente
 * del libro: puntos, abreviaturas, iniciales y números con decimales.
 */
import type { Tramo } from './lectura.ts';

const TERMINADOR = /[.?!…]+[»”’"')\]]*/gu;
const COMIENZO_DE_FRASE = /[\p{Lu}\p{N}¿¡«"“'‘([]/u;
const PALABRA = /[\p{L}\p{N}]+(?:[.,'’·-][\p{L}\p{N}]+)*/gu;
const ULTIMA_PALABRA = /[\p{L}\p{N}]+$/u;
const INICIAL = /^\p{Lu}$/u;

/** Las abreviaturas que en el libro van seguidas de algo que empieza por mayúscula o por número. */
const ABREVIATURAS: ReadonlySet<string> = new Set([
  'apdo',
  'aprox',
  'art',
  'cap',
  'caps',
  'cf',
  'dr',
  'dra',
  'ed',
  'ee',
  'fig',
  'figs',
  'ibíd',
  'núm',
  'op',
  'pág',
  'págs',
  'prof',
  'sr',
  'sra',
  'srta',
  'tel',
  'uu',
  'vol',
  'vols',
  'vs',
]);

function saltarBlancos(texto: string, desde: number): number {
  let posicion = desde;
  while (posicion < texto.length && /\s/u.test(texto.charAt(posicion))) posicion += 1;
  return posicion;
}

function esAbreviatura(texto: string, punto: number): boolean {
  const palabra = ULTIMA_PALABRA.exec(texto.slice(0, punto))?.[0] ?? '';
  return INICIAL.test(palabra) || ABREVIATURAS.has(palabra.toLowerCase());
}

function terminaFrase(texto: string, signos: string, inicio: number, fin: number): boolean {
  const siguiente = saltarBlancos(texto, fin);
  if (siguiente === texto.length) return true;
  if (siguiente === fin || !COMIENZO_DE_FRASE.test(texto.charAt(siguiente))) return false;
  return !signos.startsWith('.') || signos.startsWith('..') || !esAbreviatura(texto, inicio);
}

export function frases(texto: string): Tramo[] {
  const tramos: Tramo[] = [];
  let inicio = saltarBlancos(texto, 0);
  for (const terminador of texto.matchAll(TERMINADOR)) {
    const fin = terminador.index + terminador[0].length;
    if (terminador.index >= inicio && terminaFrase(texto, terminador[0], terminador.index, fin)) {
      tramos.push({ inicio, fin });
      inicio = saltarBlancos(texto, fin);
    }
  }
  const resto = texto.slice(inicio).trimEnd();
  if (resto !== '') tramos.push({ inicio, fin: inicio + resto.length });
  return tramos;
}

export function palabras(texto: string): Tramo[] {
  return [...texto.matchAll(PALABRA)].map((palabra) => ({
    inicio: palabra.index,
    fin: palabra.index + palabra[0].length,
  }));
}
