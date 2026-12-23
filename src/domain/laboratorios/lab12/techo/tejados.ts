/**
 * El tejado de un programa: lo más deprisa que lo dejaría ir cada parte de la GPU si las demás no contaran.
 *
 * Un programa necesita bytes de la memoria, de la L2 y de la L1, y necesita unidades que hagan sus cuentas. Todo
 * eso trabaja a la vez. Cuando una parte no da más de sí, las otras la esperan, y por eso el programa nunca pasa
 * del más bajo de sus techos.
 */
import { gastoDe } from './programa.ts';
import type { Ancho, Gasto, Operacion, Precision, Programa } from './programa.ts';

/**
 * Lo que dan de sí los SM y las cachés, medido. Va por ciclo de los SM, porque su reloj cambia con el calor y el
 * consumo. La L2 no va del todo al paso de los SM: su cifra es la de las medidas hechas cerca del reloj de `NORMAL`.
 */
export interface Tejados {
  readonly gpu: string;
  /** Bytes por ciclo de los SM, sumando los de toda la GPU. La L1 da menos si cada lectura trae poco. */
  readonly l1: Readonly<Record<Ancho, number>>;
  readonly l2: number;
  /** Operaciones por ciclo de los SM, sumando las de toda la GPU. */
  readonly unidades: Readonly<Record<Precision, Readonly<Record<Operacion, number>>>>;
}

/** Cómo va la GPU en un momento dado. */
export interface Momento {
  /** Frecuencia de los SM y de la L2. */
  readonly mhz: number;
  /** Bytes por nanosegundo que da la memoria de la tarjeta. */
  readonly memoria: number;
}

export const RECURSOS = ['memoria', 'l2', 'l1', 'unidades'] as const;
export type Recurso = (typeof RECURSOS)[number];

export interface Techo {
  readonly recurso: Recurso;
  /** Cuántas veces por nanosegundo se podría repetir el programa si solo contara este recurso. */
  readonly ritmo: number;
}

/** Lo que da un recurso en un nanosegundo: bytes, u operaciones si son las unidades. */
export function caudalDe(
  tejados: Tejados,
  momento: Momento,
  recurso: Recurso,
  { precision, operacion, lee }: Pick<Gasto, 'precision' | 'operacion' | 'lee'>,
): number {
  switch (recurso) {
    case 'memoria':
      return momento.memoria;
    case 'l2':
      return (tejados.l2 * momento.mhz) / 1000;
    case 'l1':
      return (tejados.l1[lee] * momento.mhz) / 1000;
    case 'unidades':
      return (tejados.unidades[precision][operacion] * momento.mhz) / 1000;
  }
}

/** Lo que pide el programa a un recurso cada vez que se repite. */
export const pideA = (gasto: Gasto, recurso: Recurso): number =>
  recurso === 'unidades' ? gasto.flop : gasto[recurso];

/** Los techos de un programa, del más bajo al más alto. Lo que no usa no le pone techo. */
export function techosDe(gasto: Gasto, tejados: Tejados, momento: Momento): readonly Techo[] {
  return RECURSOS.filter((recurso) => pideA(gasto, recurso) > 0)
    .map((recurso) => ({
      recurso,
      ritmo: caudalDe(tejados, momento, recurso, gasto) / pideA(gasto, recurso),
    }))
    .sort((a, b) => a.ritmo - b.ritmo);
}

/** El más bajo de los techos: contra el que choca el programa. */
export function techoDe(programa: Programa, tejados: Tejados, momento: Momento): Techo {
  const [bajo] = techosDe(gastoDe(programa), tejados, momento);
  if (bajo === undefined) throw new RangeError('Todos los programas gastan algo');
  return bajo;
}
