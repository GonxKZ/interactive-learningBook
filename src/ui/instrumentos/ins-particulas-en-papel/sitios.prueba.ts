import { describe, expect, it } from 'vitest';
import { cajaDelCapitulo, darPaso } from '#dominio/instrumentos/ins-particulas-en-papel/caja.ts';
import { alLado, camino, casillaBajo, columnaDe, cuantasJuntas, filasDeLaHoja, nivelDe } from './sitios.ts';

const en = (nombre: string, x: number, v: 1 | -1 = 1) => ({ nombre, x, v });

describe('las filas de la hoja', () => {
  it('caben todas si la historia es corta', () => {
    expect(filasDeLaHoja(0, 9)).toEqual({ visibles: 10, enBlanco: 9 });
    expect(filasDeLaHoja(9, 9)).toEqual({ visibles: 10, enBlanco: 0 });
    expect(filasDeLaHoja(2, 6)).toEqual({ visibles: 7, enBlanco: 4 });
  });

  it('si es larga, se ven siempre las mismas y queda una en blanco para seguir', () => {
    expect(filasDeLaHoja(0, 40)).toEqual({ visibles: 10, enBlanco: 9 });
    expect(filasDeLaHoja(8, 40)).toEqual({ visibles: 10, enBlanco: 1 });
    expect(filasDeLaHoja(26, 40)).toEqual({ visibles: 10, enBlanco: 1 });
    expect(filasDeLaHoja(40, 40)).toEqual({ visibles: 10, enBlanco: 1 });
  });
});

describe('la casilla de al lado', () => {
  it.each([
    [5, 1, 6],
    [5, -1, 4],
    [0, -1, 0],
    [9, 1, 9],
    [13, 1, 9],
    [-3, 1, 0],
  ] as const)('desde %i hacia %i es %i', (x, lado, casilla) => {
    expect(alLado(x, lado, 10)).toBe(casilla);
  });
});

describe('las que comparten casilla', () => {
  const particulas = [en('A', 3), en('B', 8), en('C', 3), en('D', 3)];

  it('se apilan por orden', () => {
    expect(particulas.map((una) => nivelDe(particulas, una, 10, 0))).toEqual([0, 0, 1, 2]);
  });

  it('también fuera de la caja, aunque vayan a sitios distintos: allí hay una sola columna', () => {
    const fuera = [en('A', -2), en('C', 11), en('D', 13)];
    expect(fuera.map((una) => nivelDe(fuera, una, 10, 1))).toEqual([0, 0, 1]);
    expect(fuera.map((una) => cuantasJuntas(fuera, una, 10, 1))).toEqual([1, 2, 2]);
  });

  it('se cuentan para que quepan', () => {
    expect(particulas.map((una) => cuantasJuntas(particulas, una, 10, 0))).toEqual([3, 1, 3, 3]);
  });
});

describe('la columna de una partícula', () => {
  it('es la de su casilla, contando lo que se deja fuera de la caja', () => {
    expect(columnaDe(0, 10, 0)).toBe(1);
    expect(columnaDe(9, 10, 0)).toBe(10);
    expect(columnaDe(0, 10, 1)).toBe(2);
  });

  it('si se ha salido, el borde por el que se fue', () => {
    expect(columnaDe(-1, 10, 1)).toBe(1);
    expect(columnaDe(-7, 10, 1)).toBe(1);
    expect(columnaDe(10, 10, 1)).toBe(12);
    expect(columnaDe(14, 10, 1)).toBe(12);
  });
});

describe('la casilla que hay bajo la mano', () => {
  it('es la que tiene debajo', () => {
    expect(casillaBajo(100, 100, 20, 10)).toBe(0);
    expect(casillaBajo(119.9, 100, 20, 10)).toBe(0);
    expect(casillaBajo(120, 100, 20, 10)).toBe(1);
    expect(casillaBajo(299, 100, 20, 10)).toBe(9);
  });

  it('más allá de la pared, la última', () => {
    expect(casillaBajo(20, 100, 20, 10)).toBe(0);
    expect(casillaBajo(900, 100, 20, 10)).toBe(9);
  });
});

describe('el camino de una fila a la siguiente', () => {
  it('va derecho de una casilla a la de al lado', () => {
    expect(camino(en('A', 0), en('A', 1), 10, 0)).toBe('M0.5 0L1.5 1');
    expect(camino(en('B', 3, -1), en('B', 2, -1), 10, 1)).toBe('M4.5 0L3.5 1');
  });

  it('si rebota, toca la pared', () => {
    expect(camino(en('C', 9), en('C', 8, -1), 10, 0)).toBe('M9.5 0L10 0.25L8.5 1');
    expect(camino(en('B', 0, -1), en('B', 1), 10, 1)).toBe('M1.5 0L1 0.25L2.5 1');
  });

  it('fuera de la caja se queda en el borde', () => {
    expect(camino(en('C', 10), en('C', 11), 10, 1)).toBe('M11.5 0L11.5 1');
  });

  it('con la caja del capítulo, solo C toca la pared en el tercer paso', () => {
    const antes = darPaso(darPaso(cajaDelCapitulo, true), true);
    const despues = darPaso(antes, true);
    const quebrados = antes.particulas.filter((una, i) => {
      const luego = despues.particulas[i];
      return luego !== undefined && camino(una, luego, 10, 0).split('L').length === 3;
    });
    expect(quebrados.map(({ nombre }) => nombre)).toEqual(['C']);
  });
});
