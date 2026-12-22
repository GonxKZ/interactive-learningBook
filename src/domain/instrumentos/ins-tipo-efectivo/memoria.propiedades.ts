import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { VISTAS, acceder, vacia } from './memoria.ts';
import type { Memoria, Operacion, Sitio } from './memoria.ts';

const vistas = fc.constantFrom(...VISTAS);
const valores = fc.integer({ min: -1000, max: 1000 });
const operaciones: fc.Arbitrary<Operacion> = fc.oneof(
  fc.record({ clase: fc.constant('escribir' as const), como: vistas, valor: valores }),
  fc.record({ clase: fc.constant('leer' as const), como: vistas }),
  fc.record({ clase: fc.constant('copiar' as const), desde: vistas, valor: valores }),
);
const historias = fc.array(operaciones, { maxLength: 12 });
const sitios: fc.Arbitrary<Sitio> = fc.oneof(
  fc.constant({ clase: 'pedido' } as const),
  fc.record({ clase: fc.constant('declarado' as const), tipo: vistas }),
);

const recorrer = (sitio: Sitio, historia: readonly Operacion[]): readonly Memoria[] =>
  historia.reduce<readonly Memoria[]>(
    (estados, operacion) => [...estados, acceder(estados.at(-1) ?? vacia(sitio), operacion)],
    [vacia(sitio)],
  );

describe('el tipo efectivo, pase lo que pase', () => {
  test.prop([vistas, historias])('el de un objeto declarado no cambia nunca', (tipo, historia) => {
    for (const { efectivo } of recorrer({ clase: 'declarado', tipo }, historia)) expect(efectivo).toBe(tipo);
  });

  test.prop([historias])('en la memoria pedida, escribir está siempre permitido', (historia) => {
    for (const { accesos } of recorrer({ clase: 'pedido' }, historia)) {
      for (const { operacion, permiso } of accesos) {
        if (operacion.clase !== 'leer') expect(permiso.permitido).toBe(true);
      }
    }
  });

  test.prop([sitios, historias, vistas])(
    'leer dos veces seguidas da lo mismo y no cambia nada',
    (sitio, historia, como) => {
      const memoria = recorrer(sitio, historia).at(-1) ?? vacia(sitio);
      const una = acceder(memoria, { clase: 'leer', como });
      const dos = acceder(una, { clase: 'leer', como });
      expect(una.bytes).toEqual(memoria.bytes);
      expect(una.efectivo).toBe(memoria.efectivo);
      expect(dos.accesos.at(-1)).toEqual(una.accesos.at(-1));
    },
  );

  test.prop([sitios, historias])(
    'mirar los bytes con unsigned char está siempre permitido',
    (sitio, historia) => {
      const memoria = recorrer(sitio, historia).at(-1) ?? vacia(sitio);
      expect(
        acceder(memoria, { clase: 'leer', como: 'unsigned-char' }).accesos.at(-1)?.permiso.permitido,
      ).toBe(true);
    },
  );

  test.prop([sitios, historias])('el primer acceso prohibido no cambia al seguir', (sitio, historia) => {
    const estados = recorrer(sitio, historia);
    const primera = estados.at(-1)?.primeraRota ?? null;
    for (const { primeraRota, accesos } of estados) {
      expect(primeraRota).toBe(primera !== null && accesos.length > primera ? primera : null);
    }
  });
});
