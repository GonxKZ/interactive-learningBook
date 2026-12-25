import { expect, test } from 'vitest';
import { cuerda, cuerdasDe, LADO, sitioDe } from './ruedo.ts';

test('el 0 está arriba, el 2 a la derecha y el 6 a la izquierda, y todos caben', () => {
  expect(sitioDe(0)).toEqual({ x: 50, y: 8 });
  expect(sitioDe(2)).toEqual({ x: 92, y: 50 });
  expect(sitioDe(6)).toEqual({ x: 8, y: 50 });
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
  const { traza, punta, grados, letrero } = cuerda(0, 4);
  expect(traza).toBe('M50 17.5L50 82.5');
  expect(punta).toEqual({ x: 50, y: 82.5 });
  expect(grados).toBe(90);
  expect(letrero).toEqual({ x: 50, y: 66.25 });
  expect(cuerda(2, 6).grados).toBe(180);
});

test('entre dos vecinos queda flecha, y el número va hacia dentro para no taparla', () => {
  const { traza, letrero } = cuerda(0, 1);
  const [x = 0, y = 0, x2 = 0, y2 = 0] = (traza.match(/[\d.]+/gu) ?? []).map(Number);
  expect(Math.hypot(x2 - x, y2 - y)).toBeGreaterThan(10);
  const lejos = ({ x: a, y: b }: { x: number; y: number }): number => Math.hypot(a - 50, b - 50);
  expect(lejos(letrero)).toBeLessThan(lejos({ x: (x + x2) / 2, y: (y + y2) / 2 }) - 6);
});

test('ningún número tapa la punta de otra flecha, se empiece donde se empiece', () => {
  const caminos = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((desde) => [
    [0, 1, 3, 6, 10, 15, 21, 28].map((lejos) => (desde + lejos) % 8),
    [0, 1, 2, 3, 4, 5, 6, 7].map((lejos) => (desde + lejos) % 8),
  ]);
  for (const camino of caminos) {
    const cuerdas = cuerdasDe(camino);
    for (const { de, letrero } of cuerdas) {
      for (const { punta } of cuerdas.filter((otra) => otra.de !== de)) {
        expect(Math.hypot(letrero.x - punta.x, letrero.y - punta.y)).toBeGreaterThan(5);
      }
    }
  }
});

test('ninguna cuerda pasa por encima de un grupo que no es suyo', () => {
  for (let de = 0; de < 8; de++) {
    for (let a = 0; a < 8; a++) {
      if (de === a) continue;
      const [desde, hasta] = [sitioDe(de), sitioDe(a)];
      for (const otro of [0, 1, 2, 3, 4, 5, 6, 7].filter((cual) => cual !== de && cual !== a)) {
        const { x, y } = sitioDe(otro);
        for (let parte = 0; parte <= 1; parte += 0.02) {
          const [px, py] = [desde.x + (hasta.x - desde.x) * parte, desde.y + (hasta.y - desde.y) * parte];
          expect(Math.max(Math.abs(px - x), Math.abs(py - y))).toBeGreaterThan(LADO / 2);
        }
      }
    }
  }
});

test('un camino de cuatro grupos son tres saltos', () => {
  expect(cuerdasDe([0, 1, 3, 6]).map(({ de, a }) => [de, a])).toEqual([
    [0, 1],
    [1, 3],
    [3, 6],
  ]);
  expect(cuerdasDe([5])).toEqual([]);
});
