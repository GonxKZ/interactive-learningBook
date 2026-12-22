import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { LEXICO } from './_pruebas/lexico.ts';
import { normalizar, porFaceta } from './filtro.ts';
import type { Faceta } from './filtro.ts';
import { escribirRenglon, leerRenglon } from './renglon.ts';
import { palabrasDe } from './texto.ts';

const universo = {
  anios: LEXICO.anios,
  opciones: porFaceta((faceta) => LEXICO.opciones[faceta].map(({ clave }) => clave)),
};
const elegidas = (faceta: Faceta) => fc.subarray([...universo.opciones[faceta]]);
const palabra = fc.oneof(
  fc.constantFrom(
    'libro',
    'de',
    'y',
    'años',
    '70',
    '1984',
    'desde',
    'carpeta',
    '12',
    'C++',
    '.net',
    'Łukasz',
  ),
  fc.string({ minLength: 1, maxLength: 6 }),
);
const filtros = fc.record({
  texto: fc.array(palabra, { maxLength: 5 }).map((palabras) => palabras.join(' ')),
  selecciones: fc.record({
    carpeta: elegidas('carpeta'),
    tipo: elegidas('tipo'),
    nivel: elegidas('nivel'),
    acceso: elegidas('acceso'),
    licencia: elegidas('licencia'),
    tema: elegidas('tema'),
    ruta: elegidas('ruta'),
    capitulo: elegidas('capitulo'),
  }),
  anios: fc.option(
    fc
      .tuple(fc.integer({ min: 1936, max: 2026 }), fc.integer({ min: 1936, max: 2026 }))
      .map(([una, otra]) => ({ desde: Math.min(una, otra), hasta: Math.max(una, otra) })),
    { nil: null },
  ),
});

describe('leyes del renglón', () => {
  test.prop([filtros])('leer lo que se escribe de un filtro devuelve el mismo filtro', (filtro) => {
    // Cada trozo por su lado, para no pasar del largo máximo de un renglón.
    const nada = { texto: '', selecciones: porFaceta(() => []), anios: null };
    const vuelta = (parte: typeof filtro) => leerRenglon(escribirRenglon(parte, LEXICO), LEXICO).filtro;
    const { texto } = vuelta({ ...filtro, selecciones: nada.selecciones, anios: null });
    expect(palabrasDe(texto)).toEqual(palabrasDe(filtro.texto));
    for (const faceta of [
      'carpeta',
      'tipo',
      'nivel',
      'acceso',
      'licencia',
      'tema',
      'ruta',
      'capitulo',
    ] as const) {
      const sola = { ...nada.selecciones, [faceta]: filtro.selecciones[faceta] };
      expect(vuelta({ ...nada, selecciones: sola, anios: filtro.anios })).toEqual({
        ...nada,
        selecciones: sola,
        anios: filtro.anios,
      });
    }
  });

  test.prop([fc.string({ unit: 'grapheme', maxLength: 80 })])(
    'cualquier cosa que se escriba se lee, y solo pide opciones que existen',
    (texto) => {
      const { filtro } = leerRenglon(texto, LEXICO);
      for (const [faceta, claves] of Object.entries(filtro.selecciones)) {
        const suyas: readonly string[] =
          Object.entries(universo.opciones).find(([una]) => una === faceta)?.[1] ?? [];
        for (const clave of claves) expect(suyas).toContain(clave);
      }
      expect(normalizar({ ...filtro, orden: 'anio' }, universo).selecciones).toEqual(filtro.selecciones);
    },
  );

  test.prop([fc.array(palabra, { maxLength: 8 })])(
    'cada trozo que no une algo sale en las partes, en su orden',
    (palabras) => {
      const { partes } = leerRenglon(palabras.join(' '), LEXICO);
      const escritas = partes.map(({ escrito }) => escrito).join(' ');
      let desde = 0;
      const texto = palabras.join(' ').replace(/[\s,;]+/gu, ' ');
      for (const trozo of escritas.split(' ').filter((uno) => uno !== '')) {
        const donde = texto.indexOf(trozo, desde);
        expect(donde).toBeGreaterThanOrEqual(desde);
        desde = donde + trozo.length;
      }
    },
  );
});
