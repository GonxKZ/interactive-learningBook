/**
 * Piezas de la rejilla sobre la que el trazado busca caminos.
 *
 * Cada una hace algo que se podría hacer de forma ingenua (recorrer una lista entera, comprobar cada
 * tramo contra cada muro, ordenar una lista en cada paso) pero más deprisa. Las pruebas las comparan con
 * esa forma ingenua, así que lo único que cambian es el tiempo.
 */
import { bajoDe, derechaDe } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';

export interface Segmento {
  readonly a: Punto;
  readonly b: Punto;
}

/** Lugar exacto de `valor` en una lista ordenada de menor a mayor, o `null` si no está. */
export function posicion(valores: readonly number[], valor: number): number | null {
  let bajo = 0;
  let alto = valores.length - 1;
  while (bajo <= alto) {
    const medio = (bajo + alto) >> 1;
    const visto = valores[medio] ?? 0;
    if (visto === valor) return medio;
    if (visto < valor) bajo = medio + 1;
    else alto = medio - 1;
  }
  return null;
}

/**
 * Primer índice de una lista ordenada cuyo valor pasa de `valor`, o lo iguala si `igualVale`. La
 * longitud de la lista si ninguno.
 */
export function corte(valores: readonly number[], valor: number, igualVale: boolean): number {
  let bajo = 0;
  let alto = valores.length;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    const visto = valores[medio] ?? 0;
    if (visto > valor || (igualVale && visto === valor)) alto = medio;
    else bajo = medio + 1;
  }
  return bajo;
}

export function unicosOrdenados(valores: Iterable<number>): number[] {
  return [...new Set(valores)].sort((a, b) => a - b);
}

/**
 * Líneas de la rejilla en un eje: los valores dados que caen entre `minimo` y `maximo`, y el punto
 * medio de cada par de vecinos, que es por donde un delineante pasaría la línea.
 */
export function lineas(valores: Iterable<number>, minimo: number, maximo: number): number[] {
  const base = unicosOrdenados([...valores].filter((v) => v >= minimo && v <= maximo));
  const medias = base.slice(1).map((v, i) => ((base[i] ?? v) + v) / 2);
  return unicosOrdenados([...base, ...medias]);
}

export interface RejillaTapada {
  /** `nodoTapado[i * ys.length + j]` vale 1 si el punto (xs[i], ys[j]) está dentro de algún muro. */
  readonly nodoTapado: Uint8Array;
  /**
   * `tramoTapado[2 * (i * ys.length + j)]` vale 1 si el tramo de (xs[i], ys[j]) a (xs[i + 1], ys[j])
   * entra en algún muro; `tramoTapado[2 * (i * ys.length + j) + 1]`, el de (xs[i], ys[j]) a (xs[i], ys[j + 1]).
   */
  readonly tramoTapado: Uint8Array;
}

/**
 * Qué nodos y qué tramos de la rejilla tapa cada muro, sin contar los bordes. Exige que los bordes de
 * los muros que caen dentro de la rejilla sean líneas de la rejilla: así un tramo entre dos líneas
 * vecinas queda entero dentro de un muro o entero fuera, y basta marcarlo una vez en lugar de comprobar
 * cada tramo contra todos los muros.
 */
export function taparRejilla(
  xs: readonly number[],
  ys: readonly number[],
  muros: readonly Caja[],
): RejillaTapada {
  const alto = ys.length;
  const nodoTapado = new Uint8Array(xs.length * alto);
  const tramoTapado = new Uint8Array(xs.length * alto * 2);
  for (const muro of muros) {
    // Líneas estrictamente dentro del muro, en cada eje: [i0, i1) y [j0, j1).
    const i0 = corte(xs, muro.x, false);
    const i1 = corte(xs, derechaDe(muro), true);
    const j0 = corte(ys, muro.y, false);
    const j1 = corte(ys, bajoDe(muro), true);
    for (let i = Math.max(0, i0 - 1); i < Math.min(i1, xs.length - 1); i += 1) {
      for (let j = j0; j < j1; j += 1) tramoTapado[2 * (i * alto + j)] = 1;
    }
    for (let i = i0; i < i1; i += 1) {
      for (let j = Math.max(0, j0 - 1); j < Math.min(j1, alto - 1); j += 1)
        tramoTapado[2 * (i * alto + j) + 1] = 1;
      for (let j = j0; j < j1; j += 1) nodoTapado[i * alto + j] = 1;
    }
  }
  return { nodoTapado, tramoTapado };
}

/** Montículo de mínimos: guarda estados con su coste y devuelve siempre uno de los de menor coste. */
export interface Monticulo {
  readonly costes: number[];
  readonly estados: number[];
}

export const monticuloVacio = (): Monticulo => ({ costes: [], estados: [] });

export function meter(monticulo: Monticulo, coste: number, estado: number): void {
  const { costes, estados } = monticulo;
  costes.push(coste);
  estados.push(estado);
  let i = costes.length - 1;
  while (i > 0) {
    const padre = (i - 1) >> 1;
    if ((costes[padre] ?? 0) <= coste) break;
    costes[i] = costes[padre] ?? 0;
    estados[i] = estados[padre] ?? 0;
    i = padre;
  }
  costes[i] = coste;
  estados[i] = estado;
}

/** Saca el estado de menor coste; `undefined` si no queda ninguno. */
export function sacar(monticulo: Monticulo): number | undefined {
  const { costes, estados } = monticulo;
  const primero = estados[0];
  const ultimoCoste = costes.pop();
  const ultimoEstado = estados.pop();
  if (costes.length === 0 || ultimoCoste === undefined || ultimoEstado === undefined) return primero;
  let i = 0;
  for (;;) {
    const izquierdo = 2 * i + 1;
    if (izquierdo >= costes.length) break;
    const derecho = izquierdo + 1;
    const menor =
      derecho < costes.length && (costes[derecho] ?? 0) < (costes[izquierdo] ?? 0) ? derecho : izquierdo;
    if ((costes[menor] ?? 0) >= ultimoCoste) break;
    costes[i] = costes[menor] ?? 0;
    estados[i] = estados[menor] ?? 0;
    i = menor;
  }
  costes[i] = ultimoCoste;
  estados[i] = ultimoEstado;
  return primero;
}

function solapeEn(a0: number, a1: number, b0: number, b1: number): boolean {
  return Math.min(a1, b1) > Math.max(a0, b0);
}

/** Dos tramos horizontales o verticales que van por la misma línea y comparten un trozo de longitud. */
export function seMontan({ a, b }: Segmento, p: Punto, q: Punto): boolean {
  if (a.y === b.y && p.y === q.y && a.y === p.y) {
    return solapeEn(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(p.x, q.x), Math.max(p.x, q.x));
  }
  if (a.x === b.x && p.x === q.x && a.x === p.x) {
    return solapeEn(Math.min(a.y, b.y), Math.max(a.y, b.y), Math.min(p.y, q.y), Math.max(p.y, q.y));
  }
  return false;
}

/** Quita los puntos repetidos seguidos y los que no son un codo. `null` si queda menos de dos puntos. */
export function simplificar(puntos: readonly Punto[]): readonly [Punto, Punto, ...Punto[]] | null {
  const sinRepetir = puntos.filter((p, i) => {
    const antes = puntos[i - 1];
    return !(antes?.x === p.x && antes.y === p.y);
  });
  const codos = sinRepetir.filter((p, i) => {
    const antes = sinRepetir[i - 1];
    const despues = sinRepetir[i + 1];
    if (antes === undefined || despues === undefined) return true;
    return !((antes.x === p.x && p.x === despues.x) || (antes.y === p.y && p.y === despues.y));
  });
  const [primero, segundo, ...resto] = codos;
  return primero === undefined || segundo === undefined ? null : [primero, segundo, ...resto];
}
