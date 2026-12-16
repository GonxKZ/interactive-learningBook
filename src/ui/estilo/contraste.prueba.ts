import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { apca, desdeOklch, enGamaSrgb, luminancia, srgbHex, wcag } from './contraste.ts';

const gris = (byte: number): readonly [number, number, number] => [byte / 255, byte / 255, byte / 255];

describe('de OKLCH a sRGB', () => {
  it('el blanco y el negro de OKLCH son los de sRGB', () => {
    expect(srgbHex(desdeOklch({ l: 1, c: 0, h: 0 }))).toBe('#ffffff');
    expect(srgbHex(desdeOklch({ l: 0, c: 0, h: 0 }))).toBe('#000000');
  });

  it('coincide con colores conocidos de la especificación CSS Color 4', () => {
    // Ejemplos de la especificación: rgb(255 0 0) es oklch(62.8% 0.2577 29.23).
    expect(srgbHex(desdeOklch({ l: 0.628, c: 0.2577, h: 29.23 }))).toBe('#ff0000');
    // rebeccapurple, #663399, es oklch(44.03% 0.1603 303.37).
    expect(srgbHex(desdeOklch({ l: 0.4403, c: 0.1603, h: 303.37 }))).toBe('#663399');
  });

  it('sabe cuándo un color se sale de la gama sRGB', () => {
    expect(enGamaSrgb(desdeOklch({ l: 0.7, c: 0.05, h: 200 }))).toBe(true);
    expect(enGamaSrgb(desdeOklch({ l: 0.9, c: 0.3, h: 150 }))).toBe(false);
  });
});

describe('contraste WCAG 2', () => {
  it('va de 1 a 21', () => {
    expect(wcag([0, 0, 0], [1, 1, 1])).toBeCloseTo(21, 10);
    expect(wcag([0.5, 0.5, 0.5], [0.5, 0.5, 0.5])).toBe(1);
  });

  it('da los valores de referencia de grises conocidos', () => {
    // #767676 sobre blanco es el gris más claro que llega a 4,5:1.
    expect(wcag(gris(0x76), gris(0xff))).toBeCloseTo(4.54, 2);
    expect(luminancia(gris(0x80))).toBeCloseTo(0.2158605, 6);
  });

  test.prop([
    fc.tuple(
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }),
    ),
    fc.tuple(
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }),
    ),
  ])('no depende del orden y nunca baja de 1', (a, b) => {
    expect(wcag(a, b)).toBeCloseTo(wcag(b, a), 12);
    expect(wcag(a, b)).toBeGreaterThanOrEqual(1);
    expect(wcag(a, b)).toBeLessThanOrEqual(21);
  });
});

describe('contraste APCA (W3 0.0.98G)', () => {
  it('da los valores publicados para texto negro, blanco y gris', () => {
    expect(apca(gris(0), gris(0xff))).toBeCloseTo(106.04, 1);
    expect(apca(gris(0xff), gris(0))).toBeCloseTo(-107.88, 1);
    expect(apca(gris(0x88), gris(0xff))).toBeCloseTo(63.06, 1);
    expect(apca(gris(0xff), gris(0x88))).toBeCloseTo(-68.54, 1);
  });

  it('no ve contraste entre un color y él mismo', () => {
    expect(apca(gris(0x77), gris(0x77))).toBe(0);
  });
});
