/**
 * Una ciudad cuadriculada: esquinas unidas por calles, y cada calle con lo que se tarda en recorrerla, que es lo mismo
 * a la ida que a la vuelta. Es la de `ejemplos/caminos-y-flujos/cuentas`, en pequeño.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

/** Su número, contando fila detrás de fila desde cero. */
export type Esquina = number;

export interface Plano {
  readonly filas: number;
  readonly columnas: number;
  /** Lo que tarda la calle que sale de cada esquina hacia la derecha. Las de la última columna no se usan. */
  readonly derecha: readonly number[];
  /** Y la que sale hacia abajo. */
  readonly abajo: readonly number[];
  /** Las esquinas por las que no se puede pasar. */
  readonly cortadas: readonly Esquina[];
}

export interface Calle {
  readonly hacia: Esquina;
  readonly segundos: number;
}

export type Medidas = Pick<Plano, 'filas' | 'columnas'>;

export const cuantas = ({ filas, columnas }: Medidas): number => filas * columnas;

export const filaDe = (esquina: Esquina, { columnas }: Medidas): number => Math.floor(esquina / columnas);
export const columnaDe = (esquina: Esquina, { columnas }: Medidas): number => esquina % columnas;

/** «4-5»: fila y columna, contando desde uno, como están escritas en el borde del plano. */
export const nombreDe = (esquina: Esquina, medidas: Medidas): string =>
  `${String(filaDe(esquina, medidas) + 1)}-${String(columnaDe(esquina, medidas) + 1)}`;

/** La esquina que tiene ese nombre, o `null` si en el plano no hay ninguna. */
export function esquinaDe(nombre: string, medidas: Medidas): Esquina | null {
  const partes = /^([1-9]\d*)-([1-9]\d*)$/u.exec(nombre);
  const [fila, columna] = [Number(partes?.[1]), Number(partes?.[2])];
  return fila <= medidas.filas && columna <= medidas.columnas
    ? (fila - 1) * medidas.columnas + columna - 1
    : null;
}

function tirarCalles(azar: Azar, cuantasSon: number, minimo: number, maximo: number) {
  const calles: number[] = [];
  let actual = azar;
  while (calles.length < cuantasSon) {
    const tirada = tirarEntero(actual, minimo, maximo);
    calles.push(tirada.valor);
    actual = tirada.azar;
  }
  return { calles, azar: actual };
}

export function trazar(
  medidas: Medidas,
  semilla: number,
  { minimo, maximo }: { readonly minimo: number; readonly maximo: number },
  cortadas: readonly Esquina[],
): Plano {
  const total = cuantas(medidas);
  const { calles: derecha, azar } = tirarCalles(crearAzar(semilla), total, minimo, maximo);
  const { calles: abajo } = tirarCalles(azar, total, minimo, maximo);
  return { filas: medidas.filas, columnas: medidas.columnas, derecha, abajo, cortadas };
}

/** Las calles que salen de una esquina hacia otra por la que se puede pasar: arriba, izquierda, derecha y abajo. */
export function callesDe(esquina: Esquina, plano: Plano): readonly Calle[] {
  const { filas, columnas, derecha, abajo, cortadas } = plano;
  const [fila, columna] = [filaDe(esquina, plano), columnaDe(esquina, plano)];
  const calle = (hacia: Esquina, segundos: number | undefined): readonly Calle[] =>
    segundos === undefined || cortadas.includes(hacia) ? [] : [{ hacia, segundos }];
  if (cortadas.includes(esquina)) return [];
  return [
    ...(fila > 0 ? calle(esquina - columnas, abajo[esquina - columnas]) : []),
    ...(columna > 0 ? calle(esquina - 1, derecha[esquina - 1]) : []),
    ...(columna + 1 < columnas ? calle(esquina + 1, derecha[esquina]) : []),
    ...(fila + 1 < filas ? calle(esquina + columnas, abajo[esquina]) : []),
  ];
}

/** Las calles que hay que recorrer como mínimo para ir de una a otra, si no hubiera nada cortado. */
export const manzanas = (una: Esquina, otra: Esquina, medidas: Medidas): number =>
  Math.abs(filaDe(una, medidas) - filaDe(otra, medidas)) +
  Math.abs(columnaDe(una, medidas) - columnaDe(otra, medidas));

/**
 * Lo que se tarda de verdad en llegar a cada esquina, o `null` si no se llega. Repasa todas las calles hasta que ninguna
 * mejora nada, que es Bellman-Ford: es lento y no se parece a lo que se quiere comprobar con él.
 */
export function tiemposDeVerdad(desde: Esquina, plano: Plano): readonly (number | null)[] {
  const tiempos: (number | null)[] = Array.from({ length: cuantas(plano) }, () => null);
  if (plano.cortadas.includes(desde)) return tiempos;
  tiempos[desde] = 0;
  for (let mejora = true; mejora; ) {
    mejora = false;
    for (const [esquina, suyo] of tiempos.entries()) {
      if (suyo === null) continue;
      for (const { hacia, segundos } of callesDe(esquina, plano)) {
        const antes = tiempos[hacia] ?? Infinity;
        if (suyo + segundos >= antes) continue;
        tiempos[hacia] = suyo + segundos;
        mejora = true;
      }
    }
  }
  return tiempos;
}
