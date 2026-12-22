import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sitioDeLaNota } from './sitio-de-la-nota.ts';

const lamina = { alto: 600, hoja: { desde: 80, hasta: 430 } };

describe('dónde se pega la nota de una pieza', () => {
  it('encima de la leyenda, que es lo que menos falta hace', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 200, pieza: { desde: 120, hasta: 160 } })).toBe(400);
  });

  it('arriba, si abajo taparía la pieza', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 200, pieza: { desde: 380, hasta: 420 } })).toBe(80);
  });

  it('en el lado con más sitio, si no cabe en ninguno sin tapar nada', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 380, pieza: { desde: 300, hasta: 340 } })).toBe(0);
    expect(sitioDeLaNota({ ...lamina, nota: 500, pieza: { desde: 100, hasta: 140 } })).toBe(100);
  });

  test.prop([
    fc.integer({ min: 20, max: 700 }),
    fc.integer({ min: 0, max: 560 }),
    fc.integer({ min: 1, max: 200 }),
  ])('no se sale de la lámina si cabe en ella, y si puede no tapa la pieza', (nota, desde, mide) => {
    const pieza = { desde, hasta: Math.min(lamina.alto, desde + mide) };
    const arriba = sitioDeLaNota({ ...lamina, nota, pieza });
    if (nota <= lamina.alto) {
      expect(arriba).toBeGreaterThanOrEqual(0);
      expect(arriba + nota).toBeLessThanOrEqual(lamina.alto);
    } else expect(arriba).toBe(0);
    const cabe = lamina.alto - nota >= pieza.hasta || nota <= pieza.desde;
    const tapa = arriba < pieza.hasta && pieza.desde < arriba + nota;
    if (cabe) expect(tapa).toBe(false);
  });
});
