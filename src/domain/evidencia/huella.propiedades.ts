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

describe('leyes de la huella', () => {
  test.prop([fc.jsonValue()])('el JSON canónico se lee como el dato original', (dato) => {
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
