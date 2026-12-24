import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import { altoDelTablero, ALTOS, carrilDe, CALLE, entradaDe, pistaDe, salidaDe } from './geometria.ts';
import type { Forma } from './geometria.ts';

const CUATRO: Forma = { logicas: 8, bloques: 4, paginasPorBloque: 4 };

const formas: fc.Arbitrary<Forma> = fc.record({
  logicas: fc.integer({ min: 1, max: 12 }),
  bloques: fc.integer({ min: 1, max: 6 }),
  paginasPorBloque: fc.integer({ min: 2, max: 8 }),
});

test('cada página del ordenador sale del centro de su casilla y entra por la izquierda de la suya', () => {
  expect(salidaDe(CUATRO, 0)).toEqual({ x: 62.5, y: ALTOS.casilla });
  expect(entradaDe(CUATRO, 0)).toEqual({ x: CALLE, y: 72 });
  expect(entradaDe(CUATRO, 9)).toEqual({ x: 500 + CALLE, y: 92 });
  expect(altoDelTablero(CUATRO)).toBe(142);
  expect(pistaDe(CUATRO, 7, 9)).toMatch(/^M937\.5 20V37\.8H\d{3}(\.\d)?V92H556$/u);
});

propiedad.prop([formas, fc.nat()])(
  'las pistas de un bloque no comparten carril ni se salen de su calle',
  (forma, cual) => {
    const bloque = cual % forma.bloques;
    const carriles = Array.from({ length: forma.paginasPorBloque }, (_, renglon) =>
      carrilDe(forma, bloque * forma.paginasPorBloque + renglon),
    );
    const izquierda = (1000 * bloque) / forma.bloques;
    for (const x of carriles) {
      expect(x).toBeGreaterThan(izquierda);
      expect(x).toBeLessThan(izquierda + CALLE);
    }
    // La que entra más abajo va por fuera: así ninguna cruza a otra dentro de la calle.
    expect(carriles).toEqual([...carriles].sort((a, b) => b - a));
    expect(new Set(carriles).size).toBe(carriles.length);
  },
);

propiedad.prop([formas, fc.nat(), fc.nat()])('una pista no se sale del tablero', (forma, pagina, fisica) => {
  const [, ...numeros] =
    /^M([\d.]+) ([\d.]+)V([\d.]+)H([\d.]+)V([\d.]+)H([\d.]+)$/u.exec(
      pistaDe(forma, pagina % forma.logicas, fisica % (forma.bloques * forma.paginasPorBloque)),
    ) ?? [];
  const [x0 = -1, y0 = -1, y1 = -1, x1 = -1, y2 = -1, x2 = -1] = numeros.map(Number);
  for (const x of [x0, x1, x2]) expect(x >= 0 && x <= 1000).toBe(true);
  expect(y0).toBeLessThan(y1);
  expect(y1).toBeLessThan(ALTOS.casilla + ALTOS.carriles);
  expect(y2).toBeLessThan(altoDelTablero(forma));
});
