import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { formaDe, partir, pesoDe, potenciaEscrita } from './bits.ts';
import type { GrupoDeBits } from './bits.ts';

const grupo = (cuantos: number): GrupoDeBits => ({
  id: null,
  nombre: null,
  bits: Array.from({ length: cuantos }, (_, k) => ({ id: `bit-${String(k)}`, valor: 0, peso: null })),
});

describe('una tira de bits', () => {
  it('se parte desde la derecha', () => {
    expect(partir([1, 0, 1, 1, 0], 4)).toEqual([[1], [0, 1, 1, 0]]);
    expect(partir(Array.from({ length: 23 }), 8).map(({ length }) => length)).toEqual([7, 8, 8]);
    expect(partir([], 4)).toEqual([]);
  });

  test.prop([fc.array(fc.nat(), { maxLength: 64 }), fc.constantFrom(4, 8)])(
    'al partirla no se pierde ni se cambia de sitio ningún bit, y solo el primer trozo puede ser corto',
    (cosas, cuantas) => {
      const trozos = partir(cosas, cuantas);
      expect(trozos.flat()).toEqual(cosas);
      expect(trozos.every(({ length }) => length > 0 && length <= cuantas)).toBe(true);
      expect(trozos.slice(1).every(({ length }) => length === cuantas)).toBe(true);
    },
  );

  it('escribe lo que vale cada sitio, y desde 2¹⁰ como potencia', () => {
    expect([0, 7, 9, 10, 31, -3].map(potenciaEscrita)).toEqual(['1', '128', '512', '2¹⁰', '2³¹', '2⁻³']);
  });

  it('con signo, el más alto resta y los demás suman', () => {
    expect([7, 6, 0].map((k) => pesoDe(k, 8, true))).toEqual(['−128', '64', '1']);
    expect(pesoDe(7, 8, false)).toBe('128');
    expect(pesoDe(31, 32, true)).toBe('−2³¹');
  });

  it('la corta va en un renglón, y la larga se dobla de ocho en ocho o byte a byte', () => {
    const formas = [[8], [8, 8], [1, 4, 3], [17], [1, 8, 23], [64], [8, 8, 8], [4, 4, 4, 4, 4]].map(
      (largos) => formaDe(largos.map(grupo)),
    );
    expect(formas).toEqual(['corta', 'corta', 'corta', 'larga', 'larga', 'larga', 'por-bytes', 'larga']);
  });
});
