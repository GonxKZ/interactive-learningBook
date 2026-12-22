/** Dónde queda un programa: lo que ha hecho de verdad, con los techos que tenía encima. */
import { claveDe, gastoDe } from './programa.ts';
import type { Gasto, Programa } from './programa.ts';
import { techosDe } from './tejados.ts';
import type { Momento, Recurso, Techo, Tejados } from './tejados.ts';

/** Todo lo que la mesa sabe de la GPU: sus techos y qué parte del suyo alcanza cada programa. */
export interface Maquina {
  readonly tejados: Tejados;
  /** Cómo va la GPU al dar las cifras. */
  readonly momento: Momento;
  readonly alcanza: Readonly<Record<string, number>>;
}

export interface Punto {
  readonly programa: Programa;
  readonly gasto: Gasto;
  /** Del más bajo al más alto. */
  readonly techos: readonly Techo[];
  /** Veces por nanosegundo que se repite lo más pequeño del programa, medido. */
  readonly ritmo: number;
}

export function hastaDonde(programa: Programa, { tejados, momento, alcanza }: Maquina): Punto {
  const gasto = gastoDe(programa);
  const techos = techosDe(gasto, tejados, momento);
  const parte = alcanza[claveDe(programa)];
  if (parte === undefined) throw new RangeError(`No se ha medido «${claveDe(programa)}»`);
  return { programa, gasto, techos, ritmo: parte * Math.min(...techos.map(({ ritmo }) => ritmo)) };
}

/** Operaciones por nanosegundo, o sea, GFLOP/s. */
export const gflopsDe = ({ gasto, ritmo }: Punto): number => gasto.flop * ritmo;

/** Bytes por nanosegundo que se leen y escriben en la memoria de la tarjeta. */
export const caudalDeMemoria = ({ gasto, ritmo }: Punto): number => gasto.memoria * ritmo;

/** Qué parte del tiempo trabaja un recurso. El que está más cerca de uno es el que frena a los demás. */
export function usoDe({ techos, ritmo }: Punto, recurso: Recurso): number {
  const suyo = techos.find((uno) => uno.recurso === recurso);
  return suyo === undefined ? 0 : ritmo / suyo.ritmo;
}

/** El recurso que frena al programa. */
export const freno = ({ techos }: Punto): Recurso => techos[0]?.recurso ?? 'unidades';
