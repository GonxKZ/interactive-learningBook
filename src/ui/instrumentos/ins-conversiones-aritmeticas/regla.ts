/**
 * Dónde cae un número en una regla que va del −2⁶⁴ al 2⁶⁴ con el 0 en medio. Cada raya es el doble que la anterior: si fuera
 * de una en una, el 1 y el 4 000 millones estarían en el mismo punto.
 */
import {
  bitsDe,
  cifrasDe,
  esReal,
  llevaSigno,
} from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Plataforma, Tipo } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

const RAYAS = 64;

/** De 0, que es el extremo de la izquierda, a 1. */
export function enLaRegla({ n, d }: Racional): number {
  const magnitud = Math.abs(Number(n) / Number(d));
  const rayas = Math.min(RAYAS, Math.log2(magnitud + 1));
  return 0.5 + (Math.sign(Number(n)) * rayas) / (2 * RAYAS);
}

export interface Alcance {
  readonly desde: number;
  readonly hasta: number;
  /** Lo que se aleja del 0 sin saltarse ningún entero. */
  readonly firme: number;
}
export function alcanceDe(tipo: Tipo, plataforma: Plataforma): Alcance {
  const enUnLado = (rayas: number): number => rayas / (2 * RAYAS);
  if (esReal(tipo)) return { desde: 0, hasta: 1, firme: enUnLado(cifrasDe(tipo)) };
  const bits = bitsDe(tipo, plataforma);
  const lado = enUnLado(llevaSigno(tipo) ? bits - 1 : bits);
  return { desde: llevaSigno(tipo) ? 0.5 - lado : 0.5, hasta: 0.5 + lado, firme: lado };
}

/** Lo que se escribe debajo de la regla, y dónde. */
export const MARCAS = [
  { texto: '−2⁶³', en: 0.5 - 63 / (2 * RAYAS) },
  { texto: '−2³¹', en: 0.5 - 31 / (2 * RAYAS) },
  { texto: '0', en: 0.5 },
  { texto: '2³²', en: 0.5 + 32 / (2 * RAYAS) },
  { texto: '2⁶⁴', en: 1 },
] as const;
