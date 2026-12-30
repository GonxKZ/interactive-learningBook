import { describe, expect, it } from 'vitest';
import { CAUDAL, HUECOS, leer, lecturasDe, microsegundos, trozosDe, VACIA } from './lecturas.ts';
import type { Cache, Lectura } from './lecturas.ts';

function leerTodas(partes: readonly number[]): { cache: Cache; lecturas: readonly Lectura[] } {
  let cache = VACIA;
  const lecturas = partes.map((parte) => {
    const [despues, lectura] = leer(cache, parte);
    cache = despues;
    return lectura;
  });
  return { cache, lecturas };
}
const fallos = (partes: readonly number[]): number =>
  leerTodas(partes).lecturas.filter(({ dentro }) => !dentro).length;

describe('el orden en el que se lee', () => {
  it('sin partir, una pasada detrás de otra', () => {
    expect(lecturasDe({ mib: 12, pasadas: 2, partido: false })).toEqual([0, 1, 2, 0, 1, 2]);
  });

  it('partido, todas las pasadas de un trozo antes de ir al siguiente', () => {
    const encargo = { mib: 40, pasadas: 2, partido: true };
    expect(trozosDe(encargo)).toEqual([
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8, 9],
    ]);
    expect(lecturasDe(encargo).slice(0, 11)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 5]);
  });

  it('lo que cabe no se parte', () => {
    expect(trozosDe({ mib: 28, pasadas: 3, partido: true })).toHaveLength(1);
  });
});

describe('la caché', () => {
  it('si cabe todo, solo se va a la DRAM la primera vez', () => {
    expect(fallos(lecturasDe({ mib: 32, pasadas: 3, partido: false }))).toBe(8);
  });

  it('con una parte de más no acierta nunca, porque echa la que se va a pedir después', () => {
    const { lecturas } = leerTodas(lecturasDe({ mib: 36, pasadas: 3, partido: false }));
    expect(lecturas.every(({ dentro }) => !dentro)).toBe(true);
    // La novena echa a la primera, que es la siguiente en pedirse, y así todas.
    for (const [i, { echa }] of lecturas.entries())
      if (i >= HUECOS) expect(echa).toBe(lecturas[i + 1]?.parte ?? echa);
  });

  it('partido en dos, vuelve a acertar', () => {
    expect(fallos(lecturasDe({ mib: 48, pasadas: 3, partido: true }))).toBe(12);
    expect(fallos(lecturasDe({ mib: 48, pasadas: 3, partido: false }))).toBe(36);
  });

  it('lo que se ha leído queda dentro, y ninguna está dos veces', () => {
    const { cache } = leerTodas([3, 1, 4, 1, 5, 9, 2, 6, 8, 7, 0, 3]);
    const dentro = cache.huecos.filter((parte) => parte !== null);
    expect(new Set(dentro).size).toBe(HUECOS);
    expect(cache.usadas).toEqual([5, 9, 2, 6, 8, 7, 0, 3]);
    expect(dentro.toSorted((a, b) => a - b)).toEqual(cache.usadas.toSorted((a, b) => a - b));
  });
});

it('el tiempo de una parte es el que sale de lo medido', () => {
  expect((4 * 2 ** 20) / microsegundos(false) / 1000).toBeCloseTo(CAUDAL.dram, 9);
  expect(microsegundos(false) / microsegundos(true)).toBeCloseTo(1439 / 250, 9);
});
