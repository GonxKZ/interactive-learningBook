import { describe, expect, it } from 'vitest';
import { ALTO, ANCHO, CAPAS_DE_TAPA, FALLA, LADOS, SOLAPE } from './tapa-estratos.ts';
import { CORRE } from './tapa-relieve.ts';

const puntos = (d: string): readonly (readonly [number, number])[] =>
  [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/gu)].map(([, x, y]) => [Number(x), Number(y)] as const);

describe('las capas de la tapa', () => {
  it('son ocho, de la del octavo volumen, atrás, a la del primero, delante, y la falla parte cada una en dos', () => {
    for (const lado of LADOS) {
      const suyas = CAPAS_DE_TAPA.filter((capa) => capa.lado === lado);
      expect(suyas.map(({ volumen }) => volumen)).toEqual([8, 7, 6, 5, 4, 3, 2, 1]);
      expect(suyas.map(({ cerca }) => cerca)).toEqual(
        [...suyas.map(({ cerca }) => cerca)].sort((a, b) => a - b),
      );
    }
  });

  it('el lado derecho ha bajado y queda abierto por la falla', () => {
    const [izquierda, derecha] = LADOS.map((lado) => {
      const [suya] = CAPAS_DE_TAPA.filter((capa) => capa.lado === lado);
      if (suya === undefined) throw new Error('falta una capa');
      return puntos(suya.techo);
    });
    const [xi = 0, yi = 0] = izquierda?.at(-1) ?? [];
    const [xd = 0, yd = 0] = derecha?.[0] ?? [];
    expect(yd - yi).toBeGreaterThan(FALLA.hunde * 0.8);
    // Del borde izquierdo de la falla al derecho, a la misma altura.
    expect(xd - xi - (yd - yi) * FALLA.inclina).toBeCloseTo(FALLA.hueco, 0);
  });

  it('por mucho que se corran no dejan hueco ni enseñan su final', () => {
    for (const lado of LADOS) {
      const suyas = CAPAS_DE_TAPA.filter((capa) => capa.lado === lado);
      for (const [i, capa] of suyas.entries()) {
        const xs = puntos(capa.d).map(([x]) => x);
        if (lado === 'izquierda') expect(Math.min(...xs)).toBeLessThanOrEqual(-CORRE.x);
        else expect(Math.max(...xs)).toBeGreaterThanOrEqual(ANCHO + CORRE.x);
        const delante = suyas[i + 1];
        if (delante === undefined)
          expect(Math.max(...puntos(capa.d).map(([, y]) => y))).toBeGreaterThan(ALTO + CORRE.y);
        // Lo que se separa de la de delante, que se corre un poco más que ella.
        else expect(SOLAPE).toBeGreaterThan((delante.cerca - capa.cerca) * CORRE.y * 2 + 10);
      }
    }
  });

  it('al llegar, ninguna asoma hasta que le toca', () => {
    for (const { caja, escondida } of CAPAS_DE_TAPA) expect(caja[1] + escondida).toBeGreaterThanOrEqual(ALTO);
  });

  it('cada capa cabe en su caja', () => {
    for (const { caja, d } of CAPAS_DE_TAPA) {
      const [x0, y0, ancho, alto] = caja;
      for (const [x, y] of puntos(d)) {
        expect(x).toBeGreaterThanOrEqual(x0);
        expect(x).toBeLessThanOrEqual(x0 + ancho);
        expect(y).toBeGreaterThanOrEqual(y0);
        expect(y).toBeLessThanOrEqual(y0 + alto);
      }
    }
  });

  it('el hilo se enciende de una vez, sin pararse: baja, da la vuelta en el fondo y sube', () => {
    const trozos = CAPAS_DE_TAPA.flatMap(({ hilo, volumen }) => hilo.map((trozo) => ({ ...trozo, volumen })));
    const enOrden = [...trozos].sort((a, b) => a.desde - b.desde);
    expect(enOrden.map(({ volumen }) => volumen)).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 2, 3, 4, 5, 6, 7, 8]);
    let va = 0;
    for (const { desde, dura } of enOrden) {
      expect(desde).toBeCloseTo(va, 9);
      va = desde + dura;
    }
    expect(va).toBeCloseTo(1, 9);
  });
});
