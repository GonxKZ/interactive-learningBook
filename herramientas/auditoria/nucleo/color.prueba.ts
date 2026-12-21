import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { apca, componer, contraste, contrasteExigido, luminancia } from './color.ts';

const negro = { r: 0, g: 0, b: 0 };
const blanco = { r: 255, g: 255, b: 255 };
const gris777 = { r: 0x77, g: 0x77, b: 0x77 };
const gris888 = { r: 0x88, g: 0x88, b: 0x88 };

describe('contraste WCAG 2.2', () => {
  it('la luminancia va de 0 en el negro a 1 en el blanco', () => {
    expect(luminancia(negro)).toBe(0);
    expect(luminancia(blanco)).toBeCloseTo(1, 10);
    // #777: ((0x77/255 + 0.055) / 1.055) ^ 2.4 = 0.18447, calculado a mano.
    expect(luminancia(gris777)).toBeCloseTo(0.18447, 4);
  });

  it('negro sobre blanco da 21:1 y el gris #777, el famoso 4,48:1 que no llega a 4,5', () => {
    expect(contraste(negro, blanco)).toBeCloseTo(21, 6);
    expect(contraste(gris777, blanco)).toBeCloseTo(4.478, 3);
  });

  test.prop([
    fc.record({ r: fc.nat(255), g: fc.nat(255), b: fc.nat(255) }),
    fc.record({ r: fc.nat(255), g: fc.nat(255), b: fc.nat(255) }),
  ])('el contraste no depende del orden y va de 1 a 21', (a, b) => {
    expect(contraste(a, b)).toBeCloseTo(contraste(b, a), 12);
    expect(contraste(a, b)).toBeGreaterThanOrEqual(1);
    expect(contraste(a, b)).toBeLessThanOrEqual(21);
  });

  it('el texto grande se conforma con 3:1: desde 24 px, o 18,67 px en negrita', () => {
    expect(contrasteExigido(16, false)).toBe(4.5);
    expect(contrasteExigido(23.9, false)).toBe(4.5);
    expect(contrasteExigido(24, false)).toBe(3);
    expect(contrasteExigido(18.6, true)).toBe(4.5);
    expect(contrasteExigido(18.67, true)).toBe(3);
  });
});

describe('composición de un color con transparencia', () => {
  it('mezcla en el espacio sRGB, como el navegador', () => {
    expect(componer({ r: 0, g: 0, b: 0, a: 0.5 }, blanco)).toEqual({ r: 127.5, g: 127.5, b: 127.5 });
    expect(componer({ r: 10, g: 20, b: 30, a: 1 }, blanco)).toEqual({ r: 10, g: 20, b: 30 });
    expect(componer({ r: 10, g: 20, b: 30, a: 0 }, gris888)).toEqual(gris888);
  });
});

describe('APCA (W3, versión 0.1.9)', () => {
  // Valores de referencia publicados con el algoritmo.
  it('coincide con los valores de referencia de su autor', () => {
    expect(apca(negro, blanco)).toBeCloseTo(106.04067, 4);
    expect(apca(blanco, negro)).toBeCloseTo(-107.88473, 4);
    expect(apca(gris888, blanco)).toBeCloseTo(63.05647, 4);
    expect(apca(blanco, gris888)).toBeCloseTo(-68.54146, 4);
  });

  it('dos colores casi iguales no tienen contraste', () => {
    expect(apca(gris888, gris888)).toBe(0);
    expect(apca({ r: 0x88, g: 0x88, b: 0x89 }, gris888)).toBe(0);
  });
});
