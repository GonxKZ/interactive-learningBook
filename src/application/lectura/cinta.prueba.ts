import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { dondeCae, situar } from './cinta.ts';

/** «uno» empieza en el bloque 3 y «dos», en el 10. */
const TITULOS = [
  { id: 'uno', bloque: 2 },
  { id: 'dos', bloque: 9 },
];
const TOTAL = 20;

describe('la cinta', () => {
  it('apunta el título que se tenía delante', () => {
    expect(situar('p2', TITULOS)).toEqual({ apartado: 'p2' });
    expect(situar('p3', TITULOS)).toEqual({ apartado: 'p3', titulo: 'uno', tras: 0 });
    expect(situar('p12-40', TITULOS)).toEqual({ apartado: 'p12-40', titulo: 'dos', tras: 2 });
  });

  it('sigue a su párrafo si se añaden o se quitan otros por delante', () => {
    const guardada = situar('p12-40', TITULOS);
    expect(dondeCae(guardada, TITULOS, TOTAL)).toBe('p12-40');
    expect(dondeCae(guardada, [{ id: 'dos', bloque: 4 }], 15)).toBe('p7-40');
    expect(dondeCae(guardada, [{ id: 'nuevo', bloque: 1 }, ...TITULOS], TOTAL)).toBe('p12-40');
  });

  it('si su apartado se ha quedado corto, va a lo último que queda de él', () => {
    expect(
      dondeCae(
        situar('p9-5', TITULOS),
        [TITULOS[0], { id: 'dos', bloque: 5 }].flatMap((t) => t ?? []),
        9,
      ),
    ).toBe('p5');
  });

  it('no lleva a un sitio que ya no existe', () => {
    expect(dondeCae({ apartado: 'p9999-3' }, TITULOS, TOTAL)).toBeNull();
    expect(dondeCae({ apartado: 'un-titulo' }, TITULOS, TOTAL)).toBeNull();
    expect(dondeCae({ apartado: 'p20' }, TITULOS, TOTAL)).toBe('p20');
    // Le han cambiado el nombre al apartado: queda el sitio contado desde el principio.
    expect(dondeCae({ apartado: 'p12', titulo: 'otro', tras: 2 }, TITULOS, TOTAL)).toBe('p12');
  });

  test.prop([
    fc.uniqueArray(fc.nat({ max: 60 }), { minLength: 1, maxLength: 8 }),
    fc.integer({ min: 1, max: 60 }),
    fc.nat({ max: 900 }),
    fc.nat({ max: 30 }),
  ])(
    'con el texto igual no se mueve, y con párrafos nuevos delante se mueve lo mismo',
    (lugares, bloque, letra, nuevos) => {
      const titulos = lugares.toSorted((a, b) => a - b).map((lugar) => ({ id: `t${lugar}`, bloque: lugar }));
      const sitio = letra === 0 ? `p${bloque}` : `p${bloque}-${letra}`;
      const guardada = situar(sitio, titulos);
      expect(dondeCae(guardada, titulos, 61)).toBe(sitio);
      const corridos = titulos.map(({ id, bloque: lugar }) => ({ id, bloque: lugar + nuevos }));
      if (guardada.titulo !== undefined)
        expect(dondeCae(guardada, corridos, 61 + nuevos)).toBe(
          sitio.replace(/\d+/u, String(bloque + nuevos)),
        );
    },
  );
});
