/** Cómo se escriben los números de esta mesa. */
import { escribir, racional } from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

/** Un entero de cualquier tamaño, con todas sus cifras y los millares separados. */
export const entero = (numero: string | number | bigint): string => {
  const texto = String(numero);
  const cifras = texto.replace('-', '');
  const separadas = cifras.length > 4 ? cifras.replace(/\B(?=(?:\d{3})+$)/gu, '\u202F') : cifras;
  return `${texto.startsWith('-') ? '−' : ''}${separadas}`;
};

/** Un paso de 16.16 son cinco decimales y pico: con más de ocho cifras ya no se distingue nada. */
export const enDecimal = (valor: Racional): string => escribir(valor, 8);

/** Una frase que acaba en un número. Si el número va cortado, sus puntos suspensivos ya la cierran. */
export const conPunto = (frase: string): string => (frase.endsWith('…') ? frase : `${frase}.`);

/** Lo que se ha caído por la derecha, en partes de un paso. */
export const enPasos = (caidos: number): string => `${escribir(racional(BigInt(caidos), 65_536n), 3)} pasos`;
