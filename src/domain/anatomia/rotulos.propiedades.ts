import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { contiene, segmentoCruzaCaja, seSolapan } from './geometria.ts';
import type { Caja } from './geometria.ts';
import { colocarLlamada, problemasDeRotulos } from './rotulos.ts';

const LIENZO: Caja = { x: 0, y: 0, ancho: 400, alto: 300 };
const caja = fc.record({
  x: fc.integer({ min: -20, max: 400 }),
  y: fc.integer({ min: -20, max: 300 }),
  ancho: fc.integer({ min: 1, max: 90 }),
  alto: fc.integer({ min: 1, max: 40 }),
});
const rotulos = fc
  .array(caja, { maxLength: 15 })
  .map((cajas) => cajas.map((c, i) => ({ id: `r${i}`, caja: c })));

describe('leyes de los rótulos', () => {
  test.prop([rotulos, fc.integer({ min: 0, max: 6 })])(
    'sin problemas, ninguno se sale y ningún par se pisa',
    (lista, aire) => {
      const problemas = problemasDeRotulos(lista, LIENZO, aire);
      for (const { id, caja: c } of lista) {
        expect(problemas.some((p) => p.tipo === 'se-sale' && p.id === id)).toBe(!contiene(LIENZO, c));
      }
      lista.forEach((a, i) => {
        lista.slice(i + 1).forEach((b) => {
          if (seSolapan(a.caja, b.caja)) {
            expect(problemas).toContainEqual({ tipo: 'se-pisan', a: a.id, b: b.id });
          }
        });
      });
    },
  );

  test.prop([caja, fc.array(caja, { maxLength: 12 }), fc.integer({ min: 2, max: 12 })])(
    'una llamada colocada cabe en el lienzo y ni ella ni su línea tapan nada',
    (ancla, ocupado, distancia) => {
      const llamada = colocarLlamada({
        ancla,
        medida: { ancho: 40, alto: 10 },
        ocupado,
        lienzo: LIENZO,
        distancia,
      });
      if (llamada === null) return;
      expect(contiene(LIENZO, llamada.caja)).toBe(true);
      expect(seSolapan(llamada.caja, ancla)).toBe(false);
      for (const otra of ocupado) {
        expect(seSolapan(llamada.caja, otra)).toBe(false);
        expect(segmentoCruzaCaja(llamada.desde, llamada.hasta, otra)).toBe(false);
      }
    },
  );
});
