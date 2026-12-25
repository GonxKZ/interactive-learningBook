import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';

import { homografia } from './homografia.ts';
import type { Cuatro, Punto } from './homografia.ts';

/** Lo que hace el navegador con `matrix3d` a un punto del elemento. */
function aplicar(matriz: readonly number[], [x, y]: Punto): Punto {
  const fila = (i: number): number => (matriz[i] ?? 0) * x + (matriz[4 + i] ?? 0) * y + (matriz[12 + i] ?? 0);
  return [fila(0) / fila(3), fila(1) / fila(3)];
}

const corrida = fc.double({ min: -0.35, max: 0.35, noNaN: true });
/** Un rectángulo con las esquinas movidas, sin que llegue a doblarse. */
const vistoDeLado = fc
  .tuple(corrida, corrida, corrida, corrida, corrida, corrida, corrida, corrida)
  .map(([ax, ay, bx, by, cx, cy, dx, dy]): Cuatro => [
    [300 * ax, 200 * ay],
    [300 * (1 + bx), 200 * by],
    [300 * (1 + cx), 200 * (1 + cy)],
    [300 * dx, 200 * (1 + dy)],
  ]);

test.prop([vistoDeLado, fc.double({ min: 1, max: 900, noNaN: true })])(
  'cada esquina del elemento cae en su punto',
  (puntos, ancho) => {
    const alto = 0.6 * ancho;
    const matriz = homografia([ancho, alto], puntos);
    expect(matriz).toHaveLength(16);
    const suyas: Cuatro = [
      [0, 0],
      [ancho, 0],
      [ancho, alto],
      [0, alto],
    ];
    for (const [i, esquina] of suyas.entries()) {
      const [x, y] = aplicar(matriz, esquina);
      expect(x).toBeCloseTo(puntos[i]?.[0] ?? Number.NaN, 5);
      expect(y).toBeCloseTo(puntos[i]?.[1] ?? Number.NaN, 5);
    }
  },
);

test('sin perspectiva es mover y estirar', () => {
  const matriz = homografia(
    [10, 5],
    [
      [2, 3],
      [22, 3],
      [22, 13],
      [2, 13],
    ],
  );
  // Sumar cero quita el signo a los ceros negativos.
  expect(matriz.map((n) => n + 0)).toEqual([2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 2, 3, 0, 1]);
});
