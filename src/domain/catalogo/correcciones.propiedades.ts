/**
 * Leyes de las correcciones del catálogo: una fila vigente cambia su campo y nada más, y guarda lo que
 * decía; una fila cuyo dato original ya no es el del catálogo no toca nada y se explica.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { DATOS } from '../hipergrafo/_pruebas/datos.ts';
import { corregirObras } from './correcciones.ts';
import type { CorreccionDeObra } from './correcciones.ts';
import { originalesDeLasCopias } from './copias.ts';
import { FAMILIAS_ANADIDAS, FAMILIAS_DE_LICENCIA } from './original.ts';
import type { FamiliaDeLicencia, ObraOriginal } from './original.ts';

const texto = fc.string({ unit: 'grapheme', maxLength: 20 });
const anio = fc.integer({ min: 1900, max: 2100 });
const FAMILIAS: readonly FamiliaDeLicencia[] = [...FAMILIAS_DE_LICENCIA, ...FAMILIAS_ANADIDAS];

/** Lo que una fila puede poner en cada campo, sin la obra a la que se aplica. */
type Cambio =
  | { readonly campo: 'title' | 'license' | 'canonical_url'; readonly debeDecir: string }
  | { readonly campo: 'authors'; readonly debeDecir: readonly string[] }
  | { readonly campo: 'year' | 'first_year'; readonly debeDecir: number }
  | { readonly campo: 'license_family'; readonly debeDecir: FamiliaDeLicencia }
  | { readonly campo: 'local_path'; readonly debeDecir: null };

const cambio: fc.Arbitrary<Cambio> = fc.oneof(
  fc.record({ campo: fc.constantFrom('title', 'license', 'canonical_url'), debeDecir: texto }),
  fc.record({ campo: fc.constant('authors'), debeDecir: fc.array(texto, { maxLength: 3 }) }),
  fc.record({ campo: fc.constantFrom('year', 'first_year'), debeDecir: anio }),
  fc.record({ campo: fc.constant('license_family'), debeDecir: fc.constantFrom(...FAMILIAS) }),
  fc.record({ campo: fc.constant('local_path'), debeDecir: fc.constant(null) }),
);

/** La fila que hace `cambio` en `obra` con lo que el catálogo dice hoy, o null si no tiene sentido. */
function filaSobre(obra: ObraOriginal, c: Cambio): CorreccionDeObra | null {
  const resto = { id: obra.id, motivo: 'Motivo.', prueba: 'Página 1.' };
  switch (c.campo) {
    case 'title':
    case 'license':
    case 'canonical_url':
      return { ...resto, campo: c.campo, dice: obra[c.campo], debeDecir: c.debeDecir };
    case 'authors':
      return { ...resto, campo: c.campo, dice: obra.authors, debeDecir: c.debeDecir };
    case 'year':
    case 'first_year':
      return { ...resto, campo: c.campo, dice: obra[c.campo], debeDecir: c.debeDecir };
    case 'license_family':
      return { ...resto, campo: c.campo, dice: obra.license_family, debeDecir: c.debeDecir };
    case 'local_path':
      return obra.local_path === null
        ? null
        : { ...resto, campo: c.campo, dice: obra.local_path, debeDecir: null };
  }
}

/** La misma fila escrita cuando el catálogo decía otra cosa. */
function caducada(fila: CorreccionDeObra): CorreccionDeObra {
  switch (fila.campo) {
    case 'title':
    case 'license':
    case 'canonical_url':
    case 'local_path':
      return { ...fila, dice: `${fila.dice}·` };
    case 'authors':
      return { ...fila, dice: [...fila.dice, '·'] };
    case 'year':
    case 'first_year':
      return { ...fila, dice: fila.dice + 1 };
    case 'license_family': {
      const siguiente = (FAMILIAS.indexOf(fila.dice) + 1) % FAMILIAS.length;
      return { ...fila, dice: FAMILIAS[siguiente] ?? FAMILIAS_DE_LICENCIA[0] };
    }
  }
}

const COPIAS = originalesDeLasCopias(DATOS.obras);
const igual = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Filas que se pueden aplicar: una por campo de cada obra, que cambian algo y no tocan la licencia de una copia. */
const filasVigentes = fc
  .uniqueArray(fc.tuple(fc.nat({ max: DATOS.obras.length - 1 }), cambio), {
    selector: ([i, c]) => `${i}\n${c.campo}`,
    maxLength: 12,
  })
  .map((pares) =>
    pares.flatMap(([i, c]) => {
      const obra = DATOS.obras[i];
      const fila = obra === undefined ? null : filaSobre(obra, c);
      if (fila === null || igual(fila.dice, fila.debeDecir)) return [];
      if (COPIAS.has(fila.id) && (fila.campo === 'license' || fila.campo === 'license_family')) return [];
      return [fila];
    }),
  );

const comoTexto = (valor: CorreccionDeObra['dice']): string =>
  Array.isArray(valor) ? valor.join(', ') : String(valor);

describe('las correcciones del catálogo', () => {
  test.prop([filasVigentes])('cambian su campo y nada más, y guardan lo que decía', (filas) => {
    const { obras, anotaciones, problemas } = corregirObras(DATOS.obras, filas);
    expect(problemas).toEqual([]);
    expect(obras.map((obra) => obra.id)).toEqual(DATOS.obras.map((obra) => obra.id));
    for (const [i, antes] of DATOS.obras.entries()) {
      const suyas = filas.filter((fila) => fila.id === antes.id);
      const esperada = Object.fromEntries<unknown>([
        ...Object.entries(antes),
        ...suyas.map((fila): [string, unknown] => [fila.campo, fila.debeDecir]),
      ]);
      expect(obras[i]).toEqual(esperada);
      expect(anotaciones.get(antes.id)?.map((a) => a.decia) ?? []).toEqual(
        suyas.map((f) => comoTexto(f.dice)),
      );
    }
  });

  test.prop([filasVigentes.filter((filas) => filas.length > 0), fc.nat()])(
    'una fila escrita sobre otro dato no toca nada y lo explica',
    (filas, n) => {
      const fila = filas[n % filas.length];
      if (fila === undefined) return;
      const { obras, anotaciones, problemas } = corregirObras(DATOS.obras, [caducada(fila)]);
      expect(obras).toEqual(DATOS.obras);
      expect(anotaciones.size).toBe(0);
      expect(problemas).toEqual([
        `La corrección de «${fila.id}».${fila.campo} ya no corresponde: el catálogo dice «${comoTexto(fila.dice)}».`,
      ]);
    },
  );
});
