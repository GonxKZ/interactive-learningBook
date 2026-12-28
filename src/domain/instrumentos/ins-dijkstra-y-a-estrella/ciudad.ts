/**
 * Una ciudad cuadriculada: esquinas unidas por calles, y cada calle con lo que se tarda en recorrerla, que es lo mismo a
 * la ida que a la vuelta. Es la de `ejemplos/caminos-y-flujos/cuentas`, en pequeño.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export const FILAS = 9;
export const COLUMNAS = 8;
export const ESQUINAS = FILAS * COLUMNAS;

/** Lo que tarda una calle, en segundos: entre estos dos. */
export const MINIMO = 10;
export const MAXIMO = 20;

/** El número de una esquina, contando fila detrás de fila desde cero. */
export type Esquina = number;

export const filaDe = (esquina: Esquina): number => Math.floor(esquina / COLUMNAS);
export const columnaDe = (esquina: Esquina): number => esquina % COLUMNAS;
export const enSuSitio = (fila: number, columna: number): Esquina => fila * COLUMNAS + columna;

export interface Plano {
  /** Lo que tarda la calle que sale de cada esquina hacia la derecha. Las de la última columna no se usan. */
  readonly derecha: readonly number[];
  /** Y la que sale hacia abajo. */
  readonly abajo: readonly number[];
}

function tirarCalles(azar: Azar): { readonly calles: readonly number[]; readonly azar: Azar } {
  const calles: number[] = [];
  let actual = azar;
  while (calles.length < ESQUINAS) {
    const tirada = tirarEntero(actual, MINIMO, MAXIMO);
    calles.push(tirada.valor);
    actual = tirada.azar;
  }
  return { calles, azar: actual };
}

export function trazar(semilla: number): Plano {
  const { calles: derecha, azar } = tirarCalles(crearAzar(semilla));
  return { derecha, abajo: tirarCalles(azar).calles };
}

/** La ciudad del instrumento. Se va de abajo arriba. */
export const CIUDAD = trazar(232);
export const SALIDA = enSuSitio(7, 3);
export const LLEGADA = enSuSitio(1, 4);

/** Dos muros ya hechos: uno recto, y otro que rodea por tres lados a quien viene de la salida. */
export const MUROS = {
  recto: [1, 2, 3, 4, 5, 6].map((columna) => enSuSitio(4, columna)),
  enU: [
    ...[1, 2, 3, 4, 5, 6].map((columna) => enSuSitio(3, columna)),
    ...[4, 5].flatMap((fila) => [enSuSitio(fila, 1), enSuSitio(fila, 6)]),
  ],
} as const;

export interface Calle {
  readonly hacia: Esquina;
  readonly segundos: number;
}

/** Las calles que salen de una esquina: arriba, izquierda, derecha y abajo. */
export function callesDe(esquina: Esquina, { derecha, abajo }: Plano): readonly Calle[] {
  const [fila, columna] = [filaDe(esquina), columnaDe(esquina)];
  const calle = (vale: boolean, hacia: Esquina, segundos: number | undefined): readonly Calle[] =>
    vale && segundos !== undefined ? [{ hacia, segundos }] : [];
  return [
    ...calle(fila > 0, esquina - COLUMNAS, abajo[esquina - COLUMNAS]),
    ...calle(columna > 0, esquina - 1, derecha[esquina - 1]),
    ...calle(columna + 1 < COLUMNAS, esquina + 1, derecha[esquina]),
    ...calle(fila + 1 < FILAS, esquina + COLUMNAS, abajo[esquina]),
  ];
}

/** Las calles que hay que recorrer como mínimo para ir de una a otra, si no hubiera nada cortado. */
export const manzanas = (una: Esquina, otra: Esquina): number =>
  Math.abs(filaDe(una) - filaDe(otra)) + Math.abs(columnaDe(una) - columnaDe(otra));
