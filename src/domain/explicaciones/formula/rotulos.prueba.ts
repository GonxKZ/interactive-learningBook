import { describe, expect, test } from 'vitest';
import { colocarRotulos } from './rotulos.ts';

const en = (...anclas: readonly (readonly [number, number])[]) => anclas.map(([x, ancho]) => ({ x, ancho }));

describe('colocarRotulos', () => {
  test('si caben, todos en el renglón de arriba, cada uno en su línea', () => {
    expect(colocarRotulos(en([0, 40], [50, 40], [100, 40]), 200, 3)).toEqual([
      { izquierda: 0, renglon: 0 },
      { izquierda: 50, renglon: 0 },
      { izquierda: 100, renglon: 0 },
    ]);
  });

  test('el que no cabe baja, y la línea del de abajo no cruza ningún nombre', () => {
    expect(colocarRotulos(en([0, 80], [50, 80]), 200, 3)).toEqual([
      { izquierda: 0, renglon: 1 },
      { izquierda: 50, renglon: 0 },
    ]);
  });

  test('el que se saldría por la derecha se corre lo justo, y el de su izquierda se queda encima', () => {
    expect(colocarRotulos(en([100, 60], [180, 90]), 200, 3)).toEqual([
      { izquierda: 100, renglon: 0 },
      { izquierda: 110, renglon: 1 },
    ]);
  });

  test('usa los menos renglones posibles y dice cuándo no hay manera', () => {
    expect(colocarRotulos(en([0, 80], [50, 80]), 200, 1)).toBeNull();
    expect(colocarRotulos([], 200, 1)).toEqual([]);
  });

  test('dos nombres que se tocan caben en el mismo renglón', () => {
    expect(colocarRotulos(en([0, 50], [50, 50]), 100, 1)).not.toBeNull();
  });
});
