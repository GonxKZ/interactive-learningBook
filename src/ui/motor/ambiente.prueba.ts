import { describe, expect, it } from 'vitest';
import { desdeOklch, enGamaSrgb } from '#ui/estilo/contraste.ts';
import { encendido } from './ambiente.ts';

const TONOS = [155, 255, 75, 30, 315, 205, 5, 120];

describe('el dato encendido', () => {
  // Lo que cabe en sRGB con ese tono y esa claridad, medido aparte.
  it.each([
    ['el azul, en oscuro', 0.82, 255, 0.091],
    ['el rojo, en oscuro', 0.82, 30, 0.101],
    ['el turquesa, en claro', 0.7, 205, 0.119],
    ['el verde, que cabe entero', 0.82, 155, 0.17],
  ])('no cambia de tono ni de claridad: %s', (_, l, tono, croma) => {
    const esperado = desdeOklch({ l, c: croma, h: tono });
    encendido(l, 0.17, tono).forEach((canal, i) => {
      expect(Math.abs(canal - (esperado[i] ?? NaN))).toBeLessThan(0.02);
    });
  });

  it('cabe en la pantalla en los ocho volúmenes, y no se queda corto', () => {
    for (const l of [0.7, 0.82])
      for (const h of TONOS) {
        const color = encendido(l, 0.17, h);
        expect(Math.min(...color)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...color)).toBeLessThanOrEqual(1);
        // O lleva el croma que se pide, o está en el borde de lo que cabe.
        const entero = enGamaSrgb(desdeOklch({ l, c: 0.17, h }));
        expect(entero || Math.max(...color) > 0.995 || Math.min(...color) < 0.005).toBe(true);
      }
  });

  it('en una página sin tono da un color, y no un hueco', () => {
    expect(encendido(0.7, 0.17, NaN).every(Number.isFinite)).toBe(true);
  });
});
