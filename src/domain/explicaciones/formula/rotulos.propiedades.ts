import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { colocarRotulos } from './rotulos.ts';

const ANCHO = 400;
const anclas = fc
  .uniqueArray(fc.integer({ min: 0, max: ANCHO - 1 }), { minLength: 1, maxLength: 6 })
  .chain((equis) =>
    fc.tuple(...equis.map((x) => fc.record({ x: fc.constant(x), ancho: fc.integer({ min: 10, max: 160 }) }))),
  );

describe('los rótulos de una fórmula', () => {
  test.prop([anclas, fc.integer({ min: 1, max: 6 })])(
    'no se pisan, no los cruza ninguna línea y no se salen',
    (dadas, renglones) => {
      const rotulos = colocarRotulos(dadas, ANCHO, renglones);
      fc.pre(rotulos !== null);
      if (rotulos === null) return;
      const cajas = dadas.map(({ x, ancho }, uno) => {
        const { izquierda = -1, renglon = -1 } = rotulos[uno] ?? {};
        return { x, izquierda, derecha: izquierda + ancho, renglon };
      });
      for (const caja of cajas) {
        expect(caja.izquierda).toBeGreaterThanOrEqual(0);
        expect(caja.derecha).toBeLessThanOrEqual(ANCHO);
        expect(caja.renglon).toBeLessThan(renglones);
        // La línea cae sobre su propio nombre.
        expect(caja.x >= caja.izquierda && caja.x <= caja.derecha).toBe(true);
        for (const otra of cajas) {
          if (otra === caja) continue;
          const sePisan =
            otra.renglon === caja.renglon && otra.izquierda < caja.derecha && caja.izquierda < otra.derecha;
          const laCruza = otra.renglon < caja.renglon && otra.izquierda < caja.x && caja.x < otra.derecha;
          expect({ sePisan, laCruza }).toEqual({ sePisan: false, laCruza: false });
        }
      }
    },
  );

  test.prop([anclas])('con menos renglones no hay manera: se ha usado el mínimo', (dadas) => {
    const rotulos = colocarRotulos(dadas, ANCHO, 6);
    fc.pre(rotulos !== null);
    const usados = Math.max(...(rotulos ?? []).map(({ renglon }) => renglon)) + 1;
    if (usados > 1) expect(colocarRotulos(dadas, ANCHO, usados - 1)).toBeNull();
  });
});
