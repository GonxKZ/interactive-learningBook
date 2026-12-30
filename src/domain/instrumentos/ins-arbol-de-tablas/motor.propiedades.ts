import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { PAGINAS, PISOS, cubreUnaLinea, lineaDe, tablasPara, tablasQueFaltan } from './arbol.ts';
import { mesaDelArbol } from './instrumento.ts';
import type { Accion } from './motor.ts';

/** Cerca unas de otras, para que compartan tablas, y también en cualquier parte. */
const pagina = fc.oneof(
  fc.integer({ min: 0, max: 2000 }),
  fc.integer({ min: 0, max: PAGINAS - 1 }),
  fc
    .tuple(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 3 }))
    .map(([alta, baja]) => alta * 512 ** 3 + baja * 512),
);
const cualquierNumero = fc.oneof(pagina, fc.integer({ min: -3, max: 200 }), fc.double());

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('poner', 'quitar'), pagina: cualquierNumero }),
  fc.record({
    tipo: fc.constant('poner-varias' as const),
    desde: cualquierNumero,
    cuantas: fc.oneof(fc.integer({ min: 0, max: 40 }), cualquierNumero),
    salto: fc.oneof(fc.constantFrom(1, 2, 512, 262144), cualquierNumero),
  }),
  fc.record({ tipo: fc.constantFrom('seguir', 'guion') }),
);

probarAccionesDelLector(mesaDelArbol, acciones, {
  guardadas: [
    {
      // Las seis de la segunda tanda caen en dos tablas que ya estaban: no aparece ninguna, y cambian las dos.
      en: 'escena «una-sola-pagina»',
      decisiones: [
        { tipo: 'propia', accion: { tipo: 'poner-varias', desde: 0, cuantas: 5, salto: 128 } },
        { tipo: 'propia', accion: { tipo: 'poner-varias', desde: 1, cuantas: 6, salto: 103 } },
      ],
    },
  ],
});

const conjunto = fc.uniqueArray(pagina, { maxLength: 40 });

describe('cualquier conjunto de páginas', () => {
  test.prop([pagina])('las cuatro líneas de una página la dicen entera', (una) => {
    const vuelta = PISOS.reduce<number>((suma, piso) => suma + lineaDe(una, piso) * cubreUnaLinea(piso), 0);
    expect(vuelta).toBe(una);
    for (const piso of PISOS) expect(lineaDe(una, piso)).toBeLessThan(512);
  });

  test.prop([conjunto, pagina])(
    'las que faltan para una página más son las que se añaden',
    (varias, otra) => {
      const antes = tablasPara(varias);
      const despues = tablasPara([...varias, otra]);
      expect(despues.length).toBe(antes.length + tablasQueFaltan(antes, otra).length);
      expect(new Set(despues)).toEqual(new Set([...antes, ...tablasQueFaltan(antes, otra)]));
    },
  );

  test.prop([conjunto])('ni menos de una por cada 512 páginas ni más de tres por página', (varias) => {
    const ultimas = tablasPara(varias).filter(({ piso }) => piso === 0).length;
    expect(ultimas).toBeGreaterThanOrEqual(Math.ceil(varias.length / 512));
    expect(tablasPara(varias).length).toBeLessThanOrEqual(1 + 3 * varias.length);
  });

  test.prop([conjunto])('el orden en que llegan no importa', (varias) => {
    expect(tablasPara(varias.toReversed())).toEqual(tablasPara(varias));
  });
});
