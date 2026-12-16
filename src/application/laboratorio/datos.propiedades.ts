import { isDeepStrictEqual } from 'node:util';
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { claveDe, congelar, defectosDeDatoPlano } from './datos.ts';

/** Datos planos con pocas hojas distintas, para que dos datos generados coincidan a menudo. */
const parecido = fc.anything({
  maxDepth: 2,
  maxKeys: 3,
  key: fc.constantFrom('a', 'b', 'c d'),
  values: [
    fc.constantFrom(0, -0, 1, Number.NaN, Number.POSITIVE_INFINITY),
    fc.constantFrom('a', '1', ''),
    fc.constantFrom(null, undefined, true, 1n),
  ],
});

const cualquiera = fc.anything({ withBigInt: true, withNullPrototype: true });

test.prop([cualquiera])('un dato plano no tiene defectos y su copia tiene la misma clave', (dato) => {
  expect(defectosDeDatoPlano(dato, 'dato')).toEqual([]);
  expect(claveDe(structuredClone(dato))).toBe(claveDe(dato));
});

test.prop([parecido, parecido])('dos datos tienen la misma clave si y solo si son iguales', (uno, otro) => {
  expect(claveDe(uno) === claveDe(otro)).toBe(isDeepStrictEqual(structuredClone(uno), structuredClone(otro)));
});

test.prop([fc.dictionary(fc.string(), cualquiera)])(
  'el orden de las propiedades no cambia la clave',
  (objeto) => {
    const alReves = Object.fromEntries(Object.entries(objeto).reverse());
    expect(claveDe(alReves)).toBe(claveDe(objeto));
  },
);

test.prop([cualquiera])('congelar no cambia el dato y lo deja inmutable hasta el fondo', (dato) => {
  const antes = claveDe(dato);
  congelar(dato);
  expect(claveDe(dato)).toBe(antes);
  const pendientes: unknown[] = [dato];
  while (pendientes.length > 0) {
    const valor = pendientes.pop();
    if (typeof valor === 'object' && valor !== null) {
      expect(Object.isFrozen(valor)).toBe(true);
      pendientes.push(...Reflect.ownKeys(valor).map((clave): unknown => Reflect.get(valor, clave)));
    }
  }
});
