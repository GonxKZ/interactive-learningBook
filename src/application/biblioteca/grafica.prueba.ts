import { describe, expect, it } from 'vitest';
import { anioEn, columnas, marcasDeAnios, marcasVerticales, tramoDe } from './grafica.ts';

const SIETE = { desde: 1936, hasta: 1942 };
const TOTAL = [3, 1, 0, 2, 5, 4, 0];
const FILTRADAS = [1, 0, 0, 2, 0, 1, 0];

describe('columnas de la gráfica por años', () => {
  it('con un año por columna, hay una columna por año', () => {
    const una = columnas(TOTAL, FILTRADAS, SIETE, 1);
    expect(una).toHaveLength(7);
    expect(una[0]).toEqual({ desde: 1936, hasta: 1936, total: 3, filtradas: 1 });
    expect(una[6]).toEqual({ desde: 1942, hasta: 1942, total: 0, filtradas: 0 });
  });

  it('cada columna empieza en un múltiplo de su tamaño y suma las obras de sus años', () => {
    expect(columnas(TOTAL, FILTRADAS, SIETE, 5)).toEqual([
      { desde: 1935, hasta: 1939, total: 6, filtradas: 3 },
      { desde: 1940, hasta: 1944, total: 9, filtradas: 1 },
    ]);
    expect(columnas(TOTAL, FILTRADAS, SIETE, 2).map(({ desde }) => desde)).toEqual([1936, 1938, 1940, 1942]);
  });

  it('un catálogo sin obras da una sola columna vacía', () => {
    expect(columnas([], [], { desde: 0, hasta: 0 }, 5)).toEqual([
      { desde: 0, hasta: 4, total: 0, filtradas: 0 },
    ]);
  });
});

describe('de un punto de la gráfica a sus años, y al revés', () => {
  const pares = columnas(TOTAL, FILTRADAS, SIETE, 2);

  it('sin columnas no hay años', () => {
    expect(anioEn(10, 400, [])).toBeNull();
    expect(marcasDeAnios([], 10)).toEqual([]);
  });

  it('da los años de la columna que hay debajo, sin salirse por los lados', () => {
    expect(anioEn(0, 400, pares)).toEqual({ desde: 1936, hasta: 1937 });
    expect(anioEn(99.9, 400, pares)).toEqual({ desde: 1936, hasta: 1937 });
    expect(anioEn(100, 400, pares)).toEqual({ desde: 1938, hasta: 1939 });
    expect(anioEn(-30, 400, pares)).toEqual({ desde: 1936, hasta: 1937 });
    expect(anioEn(400, 400, pares)).toEqual({ desde: 1942, hasta: 1943 });
  });

  it('el tramo de unos años va del borde de la columna del primero al de la del último', () => {
    expect(tramoDe({ desde: 1938, hasta: 1941 }, pares)).toEqual({ inicio: 0.25, fin: 0.75 });
    expect(tramoDe({ desde: 1937, hasta: 1937 }, pares)).toEqual({ inicio: 0, fin: 0.25 });
    expect(tramoDe({ desde: 1900, hasta: 2100 }, pares)).toEqual({ inicio: 0, fin: 1 });
  });
});

describe('marcas de los ejes', () => {
  it('en el de obras, pocas marcas redondas que no pasan del máximo', () => {
    expect(marcasVerticales(151)).toEqual([50, 100, 150]);
    expect(marcasVerticales(309)).toEqual([100, 200, 300]);
    expect(marcasVerticales(12)).toEqual([5, 10]);
    expect(marcasVerticales(4)).toEqual([1, 2, 3, 4]);
    expect(marcasVerticales(5)).toEqual([2, 4]);
    expect(marcasVerticales(1)).toEqual([1]);
    expect(marcasVerticales(0)).toEqual([]);
  });

  it('en el de años, los múltiplos pedidos, en el centro de su año', () => {
    const pares = columnas(TOTAL, FILTRADAS, SIETE, 2);
    expect(marcasDeAnios(pares, 5)).toEqual([{ anio: 1940, lugar: 4.5 / 8 }]);
    expect(marcasDeAnios(columnas(TOTAL, FILTRADAS, SIETE, 1), 3)).toEqual([
      { anio: 1938, lugar: 2.5 / 7 },
      { anio: 1941, lugar: 5.5 / 7 },
    ]);
  });
});
