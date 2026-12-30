import { describe, expect, it } from 'vitest';
import { alturaEn, centrosDe, colocar, hilo, masCercano, sinPisarse } from './lupa.ts';

describe('los nombres que pasan junto al testigo', () => {
  /** Diez momentos: los pares ocupan 20 píxeles y los impares, 40, con 10 de aire. */
  const altos = Array.from({ length: 10 }, (_, k) => (k % 2 === 0 ? 20 : 40));
  const centros = centrosDe(altos, 10);
  const enteros = (donde: number, alto: number): readonly number[] =>
    colocar(altos, centros, donde, alto)
      .filter(({ seVe }) => seVe === 1)
      .map(({ lugar }) => lugar);

  it('cada uno ocupa lo suyo y no pisa al de al lado', () => {
    expect(centros.slice(0, 4)).toEqual([10, 50, 90, 130]);
    const puestos = colocar(altos, centros, 5, 160);
    for (const [k, { lugar, y }] of puestos.entries()) {
      const debajo = puestos[k - 1];
      if (debajo === undefined) continue;
      expect(debajo.y - y).toBe(((altos[debajo.lugar] ?? 0) + (altos[lugar] ?? 0)) / 2 + 10);
    }
  });

  it('el de la lupa va en el centro, con los que caben a los dos lados', () => {
    expect(colocar(altos, centros, 5, 160).find(({ lugar }) => lugar === 5)?.y).toBe(80);
    expect(enteros(5, 160)).toEqual([4, 5, 6]);
  });

  it('en las puntas la lista se para y la lupa sigue', () => {
    expect(colocar(altos, centros, 0, 160)[0]).toEqual({ lugar: 0, y: 150, seVe: 1 });
    expect(enteros(0, 160)).toEqual(enteros(1, 160));
    const ultimo = colocar(altos, centros, 9, 160).at(-1);
    expect(ultimo).toEqual({ lugar: 9, y: 20, seVe: 1 });
  });

  it('si caben todos, salen todos y centrados', () => {
    const puestos = colocar([20, 20], centrosDe([20, 20], 10), 1, 110);
    expect(puestos).toEqual([
      { lugar: 0, y: 70, seVe: 1 },
      { lugar: 1, y: 40, seVe: 1 },
    ]);
  });

  it('el que sale se apaga sin asomarse más de diez píxeles', () => {
    for (let donde = 0; donde <= 9; donde += 0.05) {
      for (const { lugar, y, seVe } of colocar(altos, centros, donde, 160)) {
        const suyo = (altos[lugar] ?? 0) / 2;
        const fuera = Math.max(0, suyo - y, y + suyo - 160);
        expect(fuera).toBeLessThan(10);
        expect(seVe).toBeCloseTo(1 - fuera / 10, 6);
      }
    }
  });
});

describe('a qué momento va la lupa', () => {
  const alturas = [9, 6, 3, 3, 3, 0];

  it('al más cercano y, si ese año pasaron varios, al de en medio', () => {
    expect(masCercano(alturas, 8.2)).toBe(0);
    expect(masCercano(alturas, 3.1)).toBe(3);
    expect(masCercano(alturas, -5)).toBe(5);
  });

  it('a mitad de camino entre dos años no los mezcla', () => {
    expect(masCercano(alturas, 4.5)).toBe(1);
  });

  it('su altura entre dos momentos está entre las de los dos', () => {
    expect(alturaEn(alturas, 1)).toBe(6);
    expect(alturaEn(alturas, 1.5)).toBe(4.5);
    expect(alturaEn(alturas, 5)).toBe(0);
  });
});

describe('un hilo del testigo', () => {
  it('va de un punto a otro', () => {
    expect(hilo({ x: 1, y: 9 }, { x: 5, y: 3 }, 1)).toBe('M1 9 C1 7 5 5 5 3');
  });

  it('entre dos de la misma vertical se abre hacia un lado', () => {
    expect(hilo({ x: 1, y: 9 }, { x: 1, y: 3 }, 1.2)).toBe('M1 9 C2.2 7 2.2 5 1 3');
  });
});

describe('los años de los extremos', () => {
  it('se quedan en su sitio si no se pisan', () => {
    expect(sinPisarse([10, 50, 90], 16, 200)).toEqual([10, 50, 90]);
  });

  it('se apartan lo justo, y sin salirse por abajo', () => {
    expect(sinPisarse([10, 12, 14], 16, 200)).toEqual([10, 26, 42]);
    expect(sinPisarse([180, 190, 199], 16, 200)).toEqual([168, 184, 200]);
  });
});
