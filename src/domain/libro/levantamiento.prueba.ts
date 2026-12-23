import { describe, expect, it } from 'vitest';
import { alLevantar, alPosar, DURACION_AL_LEVANTAR, DURACION_AL_POSAR } from './levantamiento.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

describe('levantar el dibujo', () => {
  it('sale del papel en tinta y acaba en el aire y con su materia', () => {
    expect(alLevantar(0)).toEqual({ levanta: 0, materia: 0 });
    expect(alLevantar(-50)).toEqual({ levanta: 0, materia: 0 });
    expect(alLevantar(240)).toEqual({ levanta: casi(1 - (38 / 62) ** 3, 9), materia: 0 });
    expect(alLevantar(620)).toEqual({ levanta: 1, materia: casi(0.4131, 3) });
    expect(alLevantar(670).materia).toBeCloseTo(0.5, 9);
    expect(alLevantar(DURACION_AL_LEVANTAR)).toEqual({ levanta: 1, materia: 1 });
    expect(alLevantar(9000)).toEqual({ levanta: 1, materia: 1 });
  });

  it('al soltarlo vuelve a ser tinta antes de tocar el papel', () => {
    expect(alPosar(0)).toEqual({ levanta: 1, materia: 1 });
    expect(alPosar(200)).toEqual({ levanta: 1, materia: casi(0.5975, 3) });
    expect(alPosar(230).materia).toBeCloseTo(0.5, 9);
    expect(alPosar(460)).toEqual({ levanta: casi(0.5535, 3), materia: 0 });
    expect(alPosar(480).levanta).toBeCloseTo(0.5, 9);
    expect(alPosar(DURACION_AL_POSAR)).toEqual({ levanta: 0, materia: 0 });
  });

  it('nunca va hacia atrás', () => {
    for (let ms = 0; ms < DURACION_AL_LEVANTAR; ms += 10) {
      expect(alLevantar(ms + 10).levanta).toBeGreaterThanOrEqual(alLevantar(ms).levanta);
      expect(alLevantar(ms + 10).materia).toBeGreaterThanOrEqual(alLevantar(ms).materia);
      expect(alPosar(ms + 10).levanta).toBeLessThanOrEqual(alPosar(ms).levanta);
      expect(alPosar(ms + 10).materia).toBeLessThanOrEqual(alPosar(ms).materia);
    }
  });
});
