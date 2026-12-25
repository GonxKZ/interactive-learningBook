import { expect, test } from 'vitest';
import { cuerda, cuerdasDe, LADO, sitioDe } from './ruedo.ts';

test('el 0 está arriba, el 2 a la derecha y el 6 a la izquierda, y todos caben', () => {
  expect(sitioDe(0)).toEqual({ x: 50, y: 10 });
  expect(sitioDe(2)).toEqual({ x: 90, y: 50 });
  expect(sitioDe(6)).toEqual({ x: 10, y: 50 });
  for (let grupo = 0; grupo < 8; grupo++) {
    const { x, y } = sitioDe(grupo);
    for (const lado of [x, y]) {
      expect(lado - LADO / 2).toBeGreaterThanOrEqual(0);
      expect(lado + LADO / 2).toBeLessThanOrEqual(100);
    }
  }
});

test('dos grupos seguidos no se pisan', () => {
  const [uno, otro] = [sitioDe(0), sitioDe(1)];
  expect(Math.max(Math.abs(uno.x - otro.x), Math.abs(uno.y - otro.y))).toBeGreaterThan(LADO);
});

test('una cuerda sale de fuera de un grupo y llega a las puertas del otro', () => {
  const { traza, punta, grados } = cuerda(0, 4);
  expect(traza).toBe('M50 23L50 77');
  expect(punta).toEqual({ x: 50, y: 77 });
  expect(grados).toBe(90);
  expect(cuerda(2, 6).grados).toBe(180);
});

test('un camino de cuatro grupos son tres saltos', () => {
  expect(cuerdasDe([0, 1, 3, 6]).map(({ de, a }) => [de, a])).toEqual([
    [0, 1],
    [1, 3],
    [3, 6],
  ]);
  expect(cuerdasDe([5])).toEqual([]);
});
