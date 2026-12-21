import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { TrozoDeTexto } from '../instantanea.ts';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { solapes } from './solapes.ts';

const elementos = Array.from({ length: 6 }, (_, i) => elemento(`#e${i}`));
const tintas = fc.record({
  x: fc.integer({ min: 0, max: 200 }),
  y: fc.integer({ min: 0, max: 200 }),
  ancho: fc.integer({ min: 4, max: 80 }),
  alto: fc.integer({ min: 4, max: 30 }),
});
/** Hasta seis textos de elementos distintos y, aparte, los mismos en otro orden. */
const textosYOtroOrden = fc
  .array(tintas, { maxLength: 6 })
  .map((lista) => lista.map((tinta, i) => trozo(i, caja(tinta.x, tinta.y, tinta.ancho, tinta.alto))))
  .chain((textos) =>
    fc
      .shuffledSubarray(textos, { minLength: textos.length, maxLength: textos.length })
      .map((otroOrden): [TrozoDeTexto[], TrozoDeTexto[]] => [textos, otroOrden]),
  );

const pares = (textos: readonly TrozoDeTexto[]): readonly string[] =>
  solapes(instantanea({ elementos, textos }))
    .map(({ implicados }) =>
      implicados
        .map(({ selector }) => selector)
        .sort()
        .join(' + '),
    )
    .sort();

describe('solapes', () => {
  test.prop([textosYOtroOrden])(
    'el orden en que llegan los textos no cambia qué se pisa',
    ([textos, otroOrden]) => {
      expect(pares(otroOrden)).toEqual(pares(textos));
    },
  );

  test.prop([textosYOtroOrden])(
    'dos textos se pisan justo cuando su tinta comparte dos píxeles o más en cada dirección',
    ([textos]) => {
      const esperados = textos
        .flatMap((a, i) =>
          textos.slice(i + 1).flatMap((b) => {
            const ancho =
              Math.min(a.tinta.x + a.tinta.ancho, b.tinta.x + b.tinta.ancho) - Math.max(a.tinta.x, b.tinta.x);
            const alto =
              Math.min(a.tinta.y + a.tinta.alto, b.tinta.y + b.tinta.alto) - Math.max(a.tinta.y, b.tinta.y);
            // Menos de dos píxeles es el suavizado de la letra, no un choque.
            return ancho >= 2 && alto >= 2 ? [[`#e${a.elemento}`, `#e${b.elemento}`].sort().join(' + ')] : [];
          }),
        )
        .sort();
      expect(pares(textos)).toEqual(esperados);
    },
  );
});
