import { describe, expect, it } from 'vitest';
import {
  corte,
  lineas,
  meter,
  monticuloVacio,
  posicion,
  sacar,
  seMontan,
  simplificar,
  taparRejilla,
  unicosOrdenados,
} from './rejilla.ts';

const p = (x: number, y: number) => ({ x, y });

describe('buscar en una lista ordenada', () => {
  const lista = [1, 3, 5, 7, 9, 11];

  it('posicion encuentra cada valor, el primero y el último incluidos', () => {
    expect(lista.map((v) => posicion(lista, v))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('posicion no inventa un lugar para lo que no está', () => {
    expect([0, 2, 4, 12].map((v) => posicion(lista, v))).toEqual([null, null, null, null]);
    expect(posicion([], 1)).toBeNull();
  });

  it('corte da el primer valor que pasa, o que llega si se pide', () => {
    expect(corte(lista, 5, false)).toBe(3);
    expect(corte(lista, 5, true)).toBe(2);
    expect(corte(lista, 6, false)).toBe(3);
    expect(corte(lista, 6, true)).toBe(3);
    expect(corte(lista, 0, false)).toBe(0);
    expect(corte(lista, 11, false)).toBe(6);
    expect(corte(lista, 11, true)).toBe(5);
    expect(corte(lista, 50, true)).toBe(6);
  });
});

describe('líneas de la rejilla', () => {
  it('quita los repetidos y ordena', () => {
    expect(unicosOrdenados([3, 1, 3, 2, 1])).toEqual([1, 2, 3]);
  });

  it('añade el punto medio de cada par de vecinas y deja fuera lo que no cae entre los límites', () => {
    expect(lineas([0, 10, 30, -5, 50, 10], 0, 30)).toEqual([0, 5, 10, 20, 30]);
  });

  it('los límites mismos cuentan', () => {
    expect(lineas([0, 30], 0, 30)).toEqual([0, 15, 30]);
    expect(lineas([30], 0, 30)).toEqual([30]);
    expect(lineas([], 0, 30)).toEqual([]);
  });
});

describe('tapar la rejilla con los muros', () => {
  // Rejilla de 4 × 4 con un muro de (10, 10) a (20, 20): los bordes del muro son líneas de la rejilla.
  const xs = [0, 10, 15, 20];
  const ys = [0, 10, 15, 20];
  const { nodoTapado, tramoTapado } = taparRejilla(xs, ys, [{ x: 10, y: 10, ancho: 10, alto: 10 }]);
  const nodo = (i: number, j: number) => nodoTapado[i * 4 + j];
  const horizontal = (i: number, j: number) => tramoTapado[2 * (i * 4 + j)];
  const vertical = (i: number, j: number) => tramoTapado[2 * (i * 4 + j) + 1];

  it('tapa solo los nodos de dentro, no los del borde', () => {
    const tapados = [];
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) if (nodo(i, j) === 1) tapados.push([i, j]);
    expect(tapados).toEqual([[2, 2]]);
  });

  it('tapa los tramos que entran en el muro y deja los que corren por su borde', () => {
    // Horizontales en y = 15 (j = 2): de x = 10 a 15 y de 15 a 20 entran; de 0 a 10 no.
    expect([horizontal(0, 2), horizontal(1, 2), horizontal(2, 2)]).toEqual([0, 1, 1]);
    // Horizontales en el borde y = 10 (j = 1): ninguno.
    expect([horizontal(0, 1), horizontal(1, 1), horizontal(2, 1)]).toEqual([0, 0, 0]);
    // Verticales en x = 15 (i = 2): de y = 10 a 15 y de 15 a 20 entran.
    expect([vertical(2, 0), vertical(2, 1), vertical(2, 2)]).toEqual([0, 1, 1]);
    // Verticales en el borde x = 20 (i = 3): ninguno.
    expect([vertical(3, 0), vertical(3, 1), vertical(3, 2)]).toEqual([0, 0, 0]);
  });

  it('un muro que se sale de la rejilla tapa lo que cae dentro de ella', () => {
    const fuera = taparRejilla([0, 10, 20], [0, 10, 20], [{ x: -5, y: 5, ancho: 10, alto: 30 }]);
    // Línea x = 0 dentro del muro, entre y = 5 y 35: nodos (0, 1) y (0, 2); el tramo de (0, 0) a (10, 0) queda fuera.
    expect([...fuera.nodoTapado]).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0]);
    expect(fuera.tramoTapado[2 * 1]).toBe(1);
    expect(fuera.tramoTapado[0]).toBe(0);
  });
});

describe('montículo de mínimos', () => {
  it('saca de menor a mayor coste, sea cual sea el orden de entrada', () => {
    const monticulo = monticuloVacio();
    const entradas = [
      [5, 50],
      [1, 10],
      [4, 40],
      [2, 20],
      [3, 30],
      [0, 0],
      [6, 60],
    ] as const;
    for (const [coste, estado] of entradas) meter(monticulo, coste, estado);
    const salida = [];
    for (let estado = sacar(monticulo); estado !== undefined; estado = sacar(monticulo)) salida.push(estado);
    expect(salida).toEqual([0, 10, 20, 30, 40, 50, 60]);
  });

  it('vacío no devuelve nada', () => {
    expect(sacar(monticuloVacio())).toBeUndefined();
  });

  it('se puede seguir metiendo después de sacar', () => {
    const monticulo = monticuloVacio();
    meter(monticulo, 3, 3);
    meter(monticulo, 1, 1);
    expect(sacar(monticulo)).toBe(1);
    meter(monticulo, 2, 2);
    meter(monticulo, 0, 0);
    expect([sacar(monticulo), sacar(monticulo), sacar(monticulo), sacar(monticulo)]).toEqual([
      0,
      2,
      3,
      undefined,
    ]);
  });
});

describe('tramos que se montan', () => {
  it('horizontales por la misma línea que comparten un trozo', () => {
    expect(seMontan({ a: p(0, 5), b: p(10, 5) }, p(8, 5), p(20, 5))).toBe(true);
    expect(seMontan({ a: p(10, 5), b: p(0, 5) }, p(20, 5), p(8, 5))).toBe(true);
  });

  it('verticales por la misma línea que comparten un trozo', () => {
    expect(seMontan({ a: p(5, 0), b: p(5, 10) }, p(5, 8), p(5, 20))).toBe(true);
    expect(seMontan({ a: p(5, 10), b: p(5, 0) }, p(5, 20), p(5, 8))).toBe(true);
  });

  it('tocarse en un punto, ir por líneas paralelas o cruzarse no es montarse', () => {
    expect(seMontan({ a: p(0, 5), b: p(10, 5) }, p(10, 5), p(20, 5))).toBe(false);
    expect(seMontan({ a: p(0, 5), b: p(10, 5) }, p(0, 6), p(10, 6))).toBe(false);
    expect(seMontan({ a: p(5, 0), b: p(5, 10) }, p(6, 0), p(6, 10))).toBe(false);
    expect(seMontan({ a: p(0, 5), b: p(10, 5) }, p(5, 0), p(5, 10))).toBe(false);
    expect(seMontan({ a: p(5, 0), b: p(5, 10) }, p(0, 5), p(10, 5))).toBe(false);
  });
});

describe('simplificar un camino', () => {
  it('quita puntos repetidos y los que no son codo', () => {
    expect(simplificar([p(0, 0), p(0, 0), p(5, 0), p(10, 0), p(10, 5), p(10, 10), p(10, 10)])).toEqual([
      p(0, 0),
      p(10, 0),
      p(10, 10),
    ]);
  });

  it('quita también los que siguen la línea en vertical', () => {
    expect(simplificar([p(0, 0), p(0, 5), p(0, 10), p(5, 10)])).toEqual([p(0, 0), p(0, 10), p(5, 10)]);
  });

  it('deja los codos', () => {
    expect(simplificar([p(0, 0), p(5, 0), p(5, 5), p(10, 5)])).toEqual([p(0, 0), p(5, 0), p(5, 5), p(10, 5)]);
  });

  it('con menos de dos puntos distintos no hay camino', () => {
    expect(simplificar([p(1, 1), p(1, 1)])).toBeNull();
    expect(simplificar([])).toBeNull();
  });
});
