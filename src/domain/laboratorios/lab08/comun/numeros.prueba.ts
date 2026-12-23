import { describe, expect, it } from 'vitest';
import { L1D_ZEN4, normalizarGeometria } from './geometria.ts';
import { enteroEntre, potenciaDeDos, rango } from './numeros.ts';

describe('los números que pide el lector', () => {
  it('se quedan en la potencia de dos que cabe por debajo', () => {
    expect([1, 16, 17, 31, 32, 1000, 1e9].map((valor) => potenciaDeDos(valor, 16, 512))).toEqual([
      16, 16, 16, 16, 32, 512, 512,
    ]);
  });

  it('un número imposible se queda en el mínimo y un infinito en su extremo', () => {
    expect([Number.NaN, -Infinity, Infinity].map((valor) => potenciaDeDos(valor, 2, 8))).toEqual([2, 2, 8]);
    expect([Number.NaN, -3.5, 2.9, 99].map((valor) => enteroEntre(valor, 0, 8))).toEqual([0, 0, 2, 8]);
  });

  it('un rango no incluye su final, y vacío si no hay nada en medio', () => {
    expect(rango(3, 6)).toEqual([3, 4, 5]);
    expect(rango(3, 3)).toEqual([]);
    expect(rango(4, 3)).toEqual([]);
  });
});

describe('la caché que pide el lector', () => {
  it('la de un núcleo Zen 4 se queda como está', () => {
    expect(L1D_ZEN4).toEqual({ bytes: 32_768, vias: 8, bytesPorLinea: 64 });
    expect(normalizarGeometria(L1D_ZEN4)).toEqual(L1D_ZEN4);
  });

  it('tiene al menos un conjunto entero y todo en potencias de dos', () => {
    expect(normalizarGeometria({ bytes: 100, vias: 3, bytesPorLinea: 70 })).toEqual({
      bytes: 128,
      vias: 2,
      bytesPorLinea: 64,
    });
    expect(normalizarGeometria({ bytes: 1e9, vias: 99, bytesPorLinea: 1 })).toEqual({
      bytes: 65_536,
      vias: 16,
      bytesPorLinea: 16,
    });
  });
});
