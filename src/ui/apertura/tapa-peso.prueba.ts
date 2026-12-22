import { describe, expect, it } from 'vitest';
import { CERRADA, enLaMano, mover, reposa } from './tapa-peso.ts';
import type { Tapa } from './tapa-peso.ts';

/** Todas las posturas por las que pasa, imagen a imagen. */
function recorrido(desde: Tapa, laAbren: boolean, imagenes = 180, porSegundo = 60): readonly Tapa[] {
  const posturas = [desde];
  for (let i = 0; i < imagenes; i += 1)
    posturas.push(mover(posturas.at(-1) ?? desde, 1 / porSegundo, laAbren));
  return posturas;
}

describe('la tapa', () => {
  it('se abre del todo en entre uno y dos segundos y se queda quieta', () => {
    const posturas = recorrido(CERRADA, true);
    const llega = posturas.findIndex(({ grados }) => grados > 179.5) / 60;
    expect(llega).toBeGreaterThan(1);
    expect(llega).toBeLessThan(1.7);
    expect(posturas.at(-1)).toEqual({ grados: 180, velocidad: 0 });
    expect(reposa(posturas.at(-1) ?? CERRADA)).toBe(true);
  });

  it('nunca atraviesa la mesa ni el libro', () => {
    for (const { grados } of [
      ...recorrido(CERRADA, true),
      ...recorrido({ grados: 170, velocidad: 900 }, false),
    ]) {
      expect(grados).toBeGreaterThanOrEqual(0);
      expect(grados).toBeLessThanOrEqual(180);
    }
  });

  it('al posarse rebota, pero menos de tres grados', () => {
    const posturas = recorrido(CERRADA, true);
    const toca = posturas.findIndex(({ grados }) => grados > 179.5);
    expect(Math.min(...posturas.slice(toca).map(({ grados }) => grados))).toBeGreaterThan(177);
  });

  it.each([30, 60, 85])('si se suelta a %i grados se vuelve a cerrar', (grados) => {
    expect(recorrido({ grados, velocidad: 0 }, false, 240).at(-1)).toEqual(CERRADA);
  });

  it('si se suelta pasada la vertical, o lanzada, se abre', () => {
    expect(recorrido({ grados: 95, velocidad: 0 }, false, 240).at(-1)?.grados).toBe(180);
    expect(recorrido({ grados: 60, velocidad: 400 }, false, 240).at(-1)?.grados).toBe(180);
  });

  it('va igual a 30 imágenes por segundo que a 120', () => {
    const despacio = recorrido(CERRADA, true, 30, 30).at(-1)?.grados ?? 0;
    const deprisa = recorrido(CERRADA, true, 120, 120).at(-1)?.grados ?? 0;
    expect(despacio).toBeCloseTo(deprisa, 6);
  });

  it('en la mano sigue al dedo de un borde al otro', () => {
    expect([1, 0, -1].map((x) => Math.round(enLaMano(x)))).toEqual([0, 90, 180]);
    expect(enLaMano(4)).toBe(0);
  });
});
