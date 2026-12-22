import { describe, expect, test } from 'vitest';
import { paradaDe, recorridoDe } from './recorrido.ts';

const lineal = { minimo: 0, maximo: 1, paso: 0.1, escala: 'lineal' } as const;

describe('recorridoDe', () => {
  test('pasa por todos los pasos si son pocos, sin restos de la suma', () => {
    expect(recorridoDe(lineal)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    expect(recorridoDe({ minimo: 1, maximo: 4, paso: 1, escala: 'lineal' })).toEqual([1, 2, 3, 4]);
  });

  test('si el último paso no llega al máximo, el máximo también es una parada', () => {
    expect(recorridoDe({ minimo: 0, maximo: 10, paso: 4, escala: 'lineal' })).toEqual([0, 4, 8, 10]);
  });

  test('con millones de pasos se queda en unas doscientas paradas, y todas caen en un paso', () => {
    const recorrido = recorridoDe({ minimo: 0, maximo: 7_864_320, paso: 524, escala: 'lineal' });
    expect(recorrido.length).toBeGreaterThan(150);
    expect(recorrido.length).toBeLessThanOrEqual(202);
    expect(recorrido.slice(0, -1).filter((valor) => valor % 524 !== 0)).toEqual([]);
  });

  test('en escala logarítmica, cada orden de magnitud tiene las mismas paradas', () => {
    const recorrido = recorridoDe({ minimo: 1, maximo: 1e6, paso: 1, escala: 'logaritmica' });
    const entre = (desde: number, hasta: number) =>
      recorrido.filter((valor) => valor >= desde && valor < hasta).length;
    // Doscientas paradas en seis órdenes: 33 en cada uno, y una más donde coincide una parada con el borde.
    for (const orden of [1e3, 1e4, 1e5])
      expect(Math.abs(entre(orden, 10 * orden) - 33)).toBeLessThanOrEqual(1);
    expect(recorrido.at(0)).toBe(1);
    expect(recorrido.at(-1)).toBe(1e6);
    expect(new Set(recorrido).size).toBe(recorrido.length);
  });

  test('los valores que tienen que estar, están en su sitio', () => {
    expect(recorridoDe({ minimo: 0, maximo: 3, paso: 1, escala: 'lineal' }, [2, 0.25])).toEqual([
      0, 0.25, 1, 2, 3,
    ]);
  });

  test('un paso muy pequeño no se pierde', () => {
    expect(recorridoDe({ minimo: 0, maximo: 3e-9, paso: 1e-9, escala: 'lineal' })).toEqual([
      0, 1e-9, 2e-9, 3e-9,
    ]);
  });
});

describe('paradaDe', () => {
  test('la más cercana, y con dos a la misma distancia, la primera', () => {
    expect(paradaDe([0, 1, 5, 10], 5)).toBe(2);
    expect(paradaDe([0, 1, 5, 10], 8)).toBe(3);
    expect(paradaDe([0, 1, 5, 10], 3)).toBe(1);
    expect(paradaDe([0, 1, 5, 10], 99)).toBe(3);
  });
});
