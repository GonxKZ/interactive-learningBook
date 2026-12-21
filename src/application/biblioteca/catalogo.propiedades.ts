import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import { bibliotecaArbitraria } from './_pruebas/arbitrarias.ts';
import { compactar } from './catalogo.ts';
import { FACETAS } from './filtro.ts';

/** El original de una entrada, como lo entiende cualquiera: se sigue `copiaDe` mientras exista. */
function original(recursos: ReadonlyMap<string, Recurso>, id: string): string {
  const vistos = new Set<string>();
  let actual = id;
  for (;;) {
    vistos.add(actual);
    const siguiente = recursos.get(actual)?.copiaDe ?? null;
    if (siguiente === null || !recursos.has(siguiente)) return actual;
    if (vistos.has(siguiente)) return id;
    actual = siguiente;
  }
}

const UNO_POR_OBRA = ['tipo', 'nivel', 'acceso', 'licencia'] as const;

describe('leyes del catálogo compacto', () => {
  test.prop([bibliotecaArbitraria])(
    'cada documento publicable sale exactamente una vez, y ni las copias ni los de origen salen',
    (biblioteca) => {
      const { recursos } = biblioteca;
      const documentos = [...recursos.values()]
        .filter(({ id, acceso }) => original(recursos, id) === id && acceso !== 'documento-de-origen')
        .map(({ id }) => id);
      const { ids } = compactar(biblioteca).obras;
      expect(new Set(ids).size).toBe(ids.length);
      expect([...ids].sort()).toEqual(documentos.sort());
    },
  );

  test.prop([bibliotecaArbitraria])(
    'tipo, nivel, acceso y licencia reparten las obras sin solaparse',
    (biblioteca) => {
      const compacto = compactar(biblioteca);
      for (const faceta of UNO_POR_OBRA) {
        const todas = compacto.miembros[faceta].flat().sort((a, b) => a - b);
        expect(todas).toEqual(compacto.obras.ids.map((_, posicion) => posicion));
      }
    },
  );

  test.prop([bibliotecaArbitraria])(
    'cada opción tiene obras, sin repetir, y una clave que no comparte',
    (biblioteca) => {
      const compacto = compactar(biblioteca);
      for (const faceta of FACETAS) {
        const opciones = compacto.opciones[faceta];
        const miembros = compacto.miembros[faceta];
        expect(miembros).toHaveLength(opciones.length);
        expect(new Set(opciones.map(({ clave }) => clave)).size).toBe(opciones.length);
        for (const posiciones of miembros) {
          expect(posiciones.length).toBeGreaterThan(0);
          expect(new Set(posiciones).size).toBe(posiciones.length);
          for (const posicion of posiciones) {
            expect(posicion).toBeGreaterThanOrEqual(0);
            expect(posicion).toBeLessThan(compacto.obras.ids.length);
          }
          if (faceta !== 'ruta') expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
        }
      }
    },
  );

  test.prop([bibliotecaArbitraria])(
    'una obra está en su carpeta y en las de sus copias, y en ninguna más',
    (biblioteca) => {
      const { recursos } = biblioteca;
      const compacto = compactar(biblioteca);
      compacto.obras.ids.forEach((id, posicion) => {
        const esperadas = [...recursos.values()]
          .filter((recurso) => original(recursos, recurso.id) === id)
          .map(({ carpeta }) => carpeta.slice(0, 2));
        const suyas = compacto.opciones.carpeta
          .filter((_, indice) => compacto.miembros.carpeta[indice]?.includes(posicion))
          .map(({ clave }) => clave);
        expect(suyas).toEqual([...new Set(esperadas)].sort());
      });
    },
  );

  test.prop([bibliotecaArbitraria])('las obras van carpeta a carpeta, en orden', (biblioteca) => {
    const compacto = compactar(biblioteca);
    const carpetas = compacto.obras.ids.map((id) => biblioteca.recursos.get(id)?.carpeta ?? '');
    expect([...carpetas].sort()).toEqual(carpetas);
  });

  test.prop([bibliotecaArbitraria])('cabe en un JSON y sale igual', (biblioteca) => {
    const compacto = compactar(biblioteca);
    expect(JSON.parse(JSON.stringify(compacto))).toEqual(compacto);
  });

  test.prop([
    bibliotecaArbitraria.chain((b) =>
      fc.tuple(
        fc.constant(b),
        fc.shuffledSubarray([...b.recursos.values()], {
          minLength: b.recursos.size,
          maxLength: b.recursos.size,
        }),
      ),
    ),
  ])('no depende del orden en que llegan las obras', ([biblioteca, barajadas]) => {
    const otra = { ...biblioteca, recursos: new Map(barajadas.map((recurso) => [recurso.id, recurso])) };
    expect(compactar(otra)).toEqual(compactar(biblioteca));
  });
});
