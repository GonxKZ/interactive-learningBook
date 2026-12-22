import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { repartirRotulos } from './rotulos.ts';

const ANCHO = 400;
const candidatos = fc
  .uniqueArray(fc.integer({ min: 0, max: ANCHO }), { minLength: 1, maxLength: 6 })
  .chain((equis) =>
    fc.tuple(
      ...equis.map((x) =>
        fc
          .record({ ancho: fc.integer({ min: 10, max: 200 }), abajo: fc.boolean(), arriba: fc.boolean() })
          .map((resto) => ({ x, ...resto })),
      ),
    ),
  );

describe('los rótulos de una fórmula', () => {
  test.prop([candidatos])(
    'no se pisan, no los cruza ninguna línea, no se salen y van por donde pueden',
    (dados) => {
      const reparto = repartirRotulos(dados, ANCHO);
      fc.pre(reparto !== null);
      if (reparto === null) return;
      const cajas = dados.map((candidato, uno) => {
        const { izquierda = -1, renglon = -1, abajo = false } = reparto.rotulos[uno] ?? {};
        return { candidato, x: candidato.x, izquierda, derecha: izquierda + candidato.ancho, renglon, abajo };
      });
      for (const caja of cajas) {
        expect(caja.izquierda).toBeGreaterThanOrEqual(0);
        expect(caja.derecha).toBeLessThanOrEqual(ANCHO);
        expect(caja.renglon).toBeLessThan(caja.abajo ? reparto.abajo : reparto.arriba);
        expect(caja.abajo ? caja.candidato.abajo : caja.candidato.arriba).toBe(true);
        // La línea cae sobre su propio nombre.
        expect(caja.x >= caja.izquierda && caja.x <= caja.derecha).toBe(true);
        for (const otra of cajas) {
          if (otra === caja || otra.abajo !== caja.abajo) continue;
          const sePisan =
            otra.renglon === caja.renglon &&
            otra.izquierda < caja.derecha + 10 &&
            caja.izquierda < otra.derecha + 10;
          const laCruza =
            otra.renglon <= caja.renglon && otra.izquierda - 10 < caja.x && caja.x < otra.derecha + 10;
          expect({ sePisan, laCruza }).toEqual({ sePisan: false, laCruza: false });
        }
      }
    },
  );

  test.prop([candidatos])('todos los renglones que cuenta tienen algún nombre', (dados) => {
    const reparto = repartirRotulos(dados, ANCHO);
    fc.pre(reparto !== null);
    for (const [lado, cuantos] of [
      [true, reparto?.abajo ?? 0],
      [false, reparto?.arriba ?? 0],
    ] as const) {
      const usados = new Set(
        (reparto?.rotulos ?? []).filter(({ abajo }) => abajo === lado).map((uno) => uno.renglon),
      );
      expect(usados.size).toBe(cuantos);
    }
  });
});
