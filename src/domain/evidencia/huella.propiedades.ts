import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { HuellasDeFuentes } from './evidencia.ts';
import { cambiosEntre, jsonCanonico, materialDeHuella } from './huella.ts';

const huella = fc.stringMatching(/^[0-9a-f]{4}$/u);
/** Nombres cualquiera, incluidos los que llevan comillas, espacios o saltos de línea. */
const nombre = fc.string({ minLength: 1, maxLength: 12 });
const huellas: fc.Arbitrary<HuellasDeFuentes> = fc.record({
  manifiesto: huella,
  archivos: fc.uniqueArray(fc.record({ nombre, huella }), {
    maxLength: 5,
    selector: (archivo) => archivo.nombre,
  }),
});

const clavesDe = (dato: unknown): readonly string[] =>
  typeof dato === 'object' && dato !== null
    ? Object.entries(dato).flatMap(([clave, valor]) => [clave, ...clavesDe(valor)])
    : [];
/**
 * Un JSON cualquiera, sin comillas ni barras en las claves. Con ellas falla el `JSON.parse` de V8, no el
 * texto canónico. En Node 24.21 (V8 13.6.233.17):
 *
 *     JSON.parse('{"a":1,"\\"":2}')               // claves: a  "
 *     const viva = JSON.parse('{"a":1,"\\\\":2}') // claves: a  \
 *     JSON.parse('{"a":1,"\\"":2}')               // claves: a  \   ← mal
 *
 * Lo que escribe `jsonCanonico` con esas claves lo mira una prueba de ejemplo.
 */
const json = fc.jsonValue().filter((dato) => !clavesDe(dato).some((clave) => /["\\]/u.test(clave)));

describe('leyes de la huella', () => {
  test.prop([json])('el JSON canónico se lee como el dato original', (dato) => {
    expect(JSON.parse(jsonCanonico(dato))).toEqual(JSON.parse(JSON.stringify(dato)));
  });

  test.prop([fc.dictionary(fc.string(), fc.jsonValue())])(
    'el orden en que se escribieron las claves no cambia el texto',
    (objeto) => {
      const alReves = Object.fromEntries(Object.entries(objeto).reverse());
      expect(jsonCanonico(alReves)).toBe(jsonCanonico(objeto));
    },
  );

  test.prop([huellas, huellas])('dos fuentes distintas nunca dan el mismo texto', (una, otra) => {
    fc.pre(JSON.stringify(una) !== JSON.stringify(otra));
    expect(materialDeHuella(una)).not.toBe(materialDeHuella(otra));
  });

  test.prop([huellas, huellas])(
    'no hay cambios exactamente cuando las fuentes son las mismas',
    (una, otra) => {
      const iguales = JSON.stringify(una) === JSON.stringify(otra);
      expect(cambiosEntre(una, otra).length === 0).toBe(iguales);
      expect(cambiosEntre(una, una)).toEqual([]);
    },
  );
});
