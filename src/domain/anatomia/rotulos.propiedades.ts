import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { ampliar, contiene, segmentoCruzaCaja, seSolapan } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';
import { colocarLlamada, problemasDeRotulos } from './rotulos.ts';
import type { Llamada, PeticionDeLlamada } from './rotulos.ts';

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

/**
 * Los sitios donde puede ir una llamada, escritos uno a uno tal como los describe el módulo: a la
 * derecha, a la izquierda, debajo, encima, y luego las esquinas (arriba a la derecha, abajo a la
 * derecha, arriba a la izquierda, abajo a la izquierda), cada vez más lejos.
 */
function sitiosEnOrden({ ancla, medida }: PeticionDeLlamada, distancia: number): readonly Llamada[] {
  const { x, y, ancho: w, alto: h } = ancla;
  const { ancho: W, alto: H } = medida;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const sitios: Llamada[] = [];
  for (let anillo = 1; anillo <= 8; anillo += 1) {
    const s = distancia * anillo;
    const sitio = (desde: Punto, hasta: Punto, cx0: number, cy0: number): Llamada => ({
      caja: { x: cx0, y: cy0, ancho: W, alto: H },
      desde,
      hasta,
    });
    sitios.push(
      sitio({ x: x + w, y: cy }, { x: x + w + s, y: cy }, x + w + s, cy - H / 2),
      sitio({ x, y: cy }, { x: x - s, y: cy }, x - s - W, cy - H / 2),
      sitio({ x: cx, y: y + h }, { x: cx, y: y + h + s }, cx - W / 2, y + h + s),
      sitio({ x: cx, y }, { x: cx, y: y - s }, cx - W / 2, y - s - H),
      sitio({ x: x + w, y }, { x: x + w + s, y: y - s }, x + w + s, y - s - H),
      sitio({ x: x + w, y: y + h }, { x: x + w + s, y: y + h + s }, x + w + s, y + h + s),
      sitio({ x, y }, { x: x - s, y: y - s }, x - s - W, y - s - H),
      sitio({ x, y: y + h }, { x: x - s, y: y + h + s }, x - s - W, y + h + s),
    );
  }
  return sitios;
}

describe('la llamada, comparada con la búsqueda escrita a mano', () => {
  const medida = fc.record({ ancho: fc.integer({ min: 1, max: 60 }), alto: fc.integer({ min: 1, max: 20 }) });

  test.prop([caja, medida, fc.array(caja, { maxLength: 10 }), fc.integer({ min: 1, max: 14 })])(
    'es el primer sitio libre en el orden prometido, o ninguno',
    (ancla, tamano, ocupado, distancia) => {
      const peticion = { ancla, medida: tamano, ocupado, lienzo: LIENZO, distancia };
      const libre = (sitio: Llamada): boolean =>
        contiene(LIENZO, sitio.caja) &&
        !seSolapan(sitio.caja, ancla) &&
        ocupado.every(
          (otra) => !seSolapan(sitio.caja, otra) && !segmentoCruzaCaja(sitio.desde, sitio.hasta, otra),
        );
      expect(colocarLlamada(peticion)).toEqual(sitiosEnOrden(peticion, distancia).find(libre) ?? null);
    },
  );

  test.prop([rotulos, fc.integer({ min: 0, max: 6 })])(
    'los problemas son exactamente los que salen de mirar cada rótulo y cada par, en ese orden',
    (lista, aire) => {
      const esperados = [
        ...lista.filter(({ caja: c }) => !contiene(LIENZO, c)).map(({ id }) => ({ tipo: 'se-sale', id })),
        ...lista.flatMap((a, i) =>
          lista
            .slice(i + 1)
            .filter((b) => seSolapan(ampliar(a.caja, aire / 2), ampliar(b.caja, aire / 2)))
            .map((b) => ({ tipo: 'se-pisan', a: a.id, b: b.id })),
        ),
      ];
      expect(problemasDeRotulos(lista, LIENZO, aire)).toEqual(esperados);
    },
  );
});
