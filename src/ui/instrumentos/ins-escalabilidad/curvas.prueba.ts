import { describe, expect, it } from 'vitest';
import { enCorro, hastaElTope, topeDeCoste, topeDeLoQueRinden } from './curvas.ts';

describe('lo que pasa del tope', () => {
  it('se corta donde lo cruza', () => {
    const puntos = [
      [1, 1],
      [2, 2],
      [3, 4],
      [4, 9],
    ] as const;
    expect(hastaElTope(puntos, 3)).toEqual([
      [1, 1],
      [2, 2],
      [2.5, 3],
    ]);
  });

  it('se deja como está si no pasa ninguno, y no queda nada si pasan todos', () => {
    expect(hastaElTope([[1, 1]], 3)).toEqual([[1, 1]]);
    expect(hastaElTope([[1, 5]], 3)).toEqual([]);
  });
});

describe('las escalas', () => {
  it('salen de la historia que más rinde y de la que más paga', () => {
    // Con σ = 0,05, dieciséis hilos rinden 9,14. Con κ = 0,02, ponerse de acuerdo cuesta 16 · 15 · 0,02.
    expect(topeDeLoQueRinden('ponerse-de-acuerdo', false)).toBe(10);
    expect(topeDeCoste('ponerse-de-acuerdo')).toBeCloseTo(4.8);
  });

  it('las ponen los puntos medidos si la curva la mueve quien lee', () => {
    expect(topeDeLoQueRinden('libre', true)).toBe(3);
  });
});

it('los hilos del corro están todos a la misma distancia del medio, y el primero, arriba', () => {
  const sitios = enCorro(5);
  expect(sitios[0]).toEqual([50, 8]);
  for (const [x, y] of sitios) expect(Math.hypot(x - 50, y - 50)).toBeCloseTo(42);
});
