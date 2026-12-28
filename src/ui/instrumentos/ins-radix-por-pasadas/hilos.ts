/** Los hilos que llevan cada ficha a su contador y, de ahí, a su casilla. A lo ancho todo va de 0 a 1. */
import { cifraDeAhora, elQueToca } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import { cifraDe } from '#dominio/instrumentos/ins-radix-por-pasadas/reparto.ts';

export interface Hilo {
  readonly de: number;
  readonly a: number;
}

const centro = (cual: number, deCuantos: number): number => (cual + 0.5) / deCuantos;

/** De la lista a los contadores. Al contar bajan todas las fichas, y al colocar, solo la que toca. */
export function bajan(estado: Estado): readonly Hilo[] {
  const { de, fase, montones } = estado;
  const toca = elQueToca(estado);
  const van = fase === 'sumar' ? de : toca === null ? [] : [toca];
  return van.map((numero) => ({
    de: centro(de.indexOf(numero), de.length),
    a: centro(cifraDe(numero, cifraDeAhora(estado)), montones.length),
  }));
}

/** Del contador a la casilla que dice. */
export function salen(estado: Estado): readonly Hilo[] {
  const { a, montones } = estado;
  const toca = elQueToca(estado);
  const cual = toca === null ? -1 : cifraDe(toca, cifraDeAhora(estado));
  const casilla = montones[cual];
  return casilla === undefined ? [] : [{ de: centro(cual, montones.length), a: centro(casilla, a.length) }];
}

export const trazo = ({ de, a }: Hilo): string => `M${de} 0C${de} 0.6 ${a} 0.4 ${a} 1`;
