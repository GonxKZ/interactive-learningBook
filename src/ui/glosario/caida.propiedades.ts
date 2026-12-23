import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { AL_CUADRADO, caer, GRAVEDAD } from './caida.ts';

describe('la caída de una piedra', () => {
  test.prop([
    fc.integer({ min: 1, max: 5 }),
    fc.double({ min: -1, max: 1, noNaN: true }),
    fc.double({ min: 0, max: 1, noNaN: true }),
    fc.integer({ min: 40, max: 1200 }),
  ])('tarda lo que tarda en caer, y las de más arriba se sueltan después', (altura, lado, suerte, abajo) => {
    const { espera, dura, aLado, giro } = caer(altura, lado, suerte, abajo);
    // Medio g por el tiempo al cuadrado, con el milisegundo a que se redondea.
    expect(Math.abs((GRAVEDAD * (dura / 1000) ** 2) / 2 - abajo)).toBeLessThan(2.5);
    expect(caer(altura + 1, lado, suerte, abajo).espera).toBeGreaterThan(espera);
    // Gira hacia el lado al que se va, como quien rueda.
    expect(Math.sign(giro)).toBe(Math.sign(aLado));
  });

  it('la curva es t², y no una que se le parece', () => {
    const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (AL_CUADRADO.match(/[\d.]+/gu) ?? []).map(Number);
    const bezier = (a: number, b: number, s: number): number =>
      3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s ** 2 * b + s ** 3;
    for (let s = 0; s <= 1; s += 0.05) expect(bezier(y1, y2, s)).toBeCloseTo(bezier(x1, x2, s) ** 2, 3);
  });
});
