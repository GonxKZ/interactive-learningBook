import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { rasgar } from './rasgado.ts';
import type { Caja, Lado } from './rasgado.ts';

/** Un texto colocado como lo hace el navegador: palabras de izquierda a derecha que no se salen de la tira. */
const texto = fc
  .record({
    ancho: fc.integer({ min: 120, max: 900 }),
    espacio: fc.integer({ min: 4, max: 14 }),
    palabras: fc.array(fc.integer({ min: 6, max: 110 }), { minLength: 1, maxLength: 24 }),
    semilla: fc.nat(),
  })
  .map(({ ancho, espacio, palabras, semilla }) => {
    const [alto, interlinea, margen] = [22, 30, 12];
    const cajas: Caja[] = [];
    let [x, y] = [margen, margen];
    for (const palabra of palabras) {
      const mide = Math.min(palabra, ancho - 2 * margen);
      if (x > margen && x + mide > ancho - margen) [x, y] = [margen, y + interlinea];
      cajas.push({ x, y, ancho: mide, alto });
      x += mide + espacio;
    }
    return { cajas, tira: { ancho, alto: y + alto + margen }, semilla };
  });

describe('un rasgón cualquiera', () => {
  test.prop([texto])('va de arriba abajo de la tira sin salirse de ella', ({ cajas, tira, semilla }) => {
    const { borde } = rasgar(cajas, tira, semilla);
    expect(borde[0]?.y).toBe(0);
    expect(borde.at(-1)?.y).toBe(tira.alto);
    for (const { x, y } of borde) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(tira.ancho);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(tira.alto);
    }
  });

  test.prop([texto])('nunca pasa por encima de una palabra', ({ cajas, tira, semilla }) => {
    const { borde, lados } = rasgar(cajas, tira, semilla);
    expect(lados).toHaveLength(cajas.length);
    for (const [i, { x, y, ancho, alto }] of cajas.entries()) {
      for (const punto of borde) {
        if (punto.y <= y || punto.y >= y + alto) continue;
        if (lados[i] === 'izquierda') expect(punto.x).toBeGreaterThanOrEqual(x + ancho);
        else expect(punto.x).toBeLessThanOrEqual(x);
      }
    }
  });

  // El pedazo de la derecha se aparta hacia abajo y hacia la derecha: solo se montaría sobre una palabra del
  // otro si alguna, más abajo, llegara más a la derecha que donde empieza lo suyo.
  test.prop([texto])('al abrirse, ningún pedazo se monta sobre el otro', ({ cajas, tira, semilla }) => {
    const { lados } = rasgar(cajas, tira, semilla);
    const de = (lado: Lado) => cajas.filter((_, i) => lados[i] === lado);
    for (const derecha of de('derecha')) {
      for (const izquierda of de('izquierda')) {
        if (izquierda.y > derecha.y) expect(izquierda.x + izquierda.ancho).toBeLessThanOrEqual(derecha.x);
      }
    }
  });
});
