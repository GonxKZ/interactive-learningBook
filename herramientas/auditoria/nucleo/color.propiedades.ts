import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { componer, contraste, luminancia } from './color.ts';

const canal = fc.integer({ min: 0, max: 255 });
const colores = fc.record({ r: canal, g: canal, b: canal });

describe('colores', () => {
  test.prop([colores, colores])('el contraste no depende del orden y va de 1 a 21', (a, b) => {
    const valor = contraste(a, b);
    expect(valor).toBeCloseTo(contraste(b, a), 12);
    expect(valor).toBeGreaterThanOrEqual(1);
    expect(valor).toBeLessThanOrEqual(21 + 1e-9);
  });

  test.prop([colores, colores])(
    'un color opaco tapa su fondo y uno transparente lo deja ver',
    (frente, fondo) => {
      expect(componer({ ...frente, a: 1 }, fondo)).toEqual(frente);
      expect(componer({ ...frente, a: 0 }, fondo)).toEqual(fondo);
    },
  );

  test.prop([canal, canal])('un gris más claro tiene más luminancia', (oscuro, claro) => {
    fc.pre(oscuro < claro);
    const gris = (nivel: number) => ({ r: nivel, g: nivel, b: nivel });
    expect(luminancia(gris(oscuro))).toBeLessThan(luminancia(gris(claro)));
  });
});
