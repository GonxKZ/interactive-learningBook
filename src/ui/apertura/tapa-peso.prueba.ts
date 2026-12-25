import { describe, expect, it } from 'vitest';
import { CERRADA, enLaMano, laAcabaDeAbrir, llevar, mover, reposa, soltada } from './tapa-peso.ts';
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

  it('en la mano coge la velocidad del dedo, lleguen los avisos como lleguen', () => {
    // De 0 a 60 grados en un tercio de segundo: 180 por segundo.
    const con = (avisos: number): number => {
      let tapa = CERRADA;
      for (let i = 1; i <= avisos; i += 1) tapa = llevar(tapa, (60 * i) / avisos, 1 / 3 / avisos);
      return tapa.velocidad;
    };
    for (const avisos of [10, 20, 200]) expect(Math.abs(con(avisos) - 180)).toBeLessThan(6);
    // Dos avisos a la vez no son una velocidad infinita.
    expect(llevar({ grados: 10, velocidad: 50 }, 12, 0).velocidad).toBe(50);
  });

  it('si el dedo se para antes de soltarla, no sale lanzada', () => {
    const lanzada = llevar(CERRADA, 53, 0.02);
    expect(lanzada.velocidad).toBeGreaterThan(250);
    expect(soltada(lanzada, 0)).toEqual(lanzada);
    const parada = soltada(lanzada, 0.15);
    expect(parada.velocidad).toBeLessThan(25);
    expect(recorrido(parada, false, 240).at(-1)).toEqual(CERRADA);
  });

  it('si se suelta cerca del lomo, la mano la acaba de abrir, menos si ya la traía de vuelta', () => {
    // Con el lomo en el borde de la pantalla, el dedo no llega más allá de la vertical.
    const con = (x: number, velocidad = 0): boolean => laAcabaDeAbrir({ grados: enLaMano(x), velocidad });
    expect([0.65, 0.4].map((x) => con(x))).toEqual([false, false]);
    expect([0.3, 0.01, -0.3].map((x) => con(x))).toEqual([true, true, true]);
    expect(con(0.3, -200)).toBe(false);
  });

  it('en la mano sigue al dedo de un borde al otro', () => {
    expect([1, 0, -1].map((x) => Math.round(enLaMano(x)))).toEqual([0, 90, 180]);
    expect(enLaMano(4)).toBe(0);
  });
});
