import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { cotaDeSumas, maximoErrorRelativo, redondearDecimal } from './decimal.ts';
import { CERO, absoluto, comparar, multiplicar, racional, restar, sumar } from './racional.ts';

const numero = fc
  .tuple(fc.bigInt({ min: -(10n ** 9n), max: 10n ** 9n }), fc.integer({ min: 0, max: 8 }))
  .map(([n, lugar]) => racional(n, 10n ** BigInt(lugar)));
const cifras = fc.integer({ min: 1, max: 8 });

test.prop([numero, cifras])('redondear dos veces es redondear una', (valor, cuantas) => {
  const una = redondearDecimal(valor, cuantas);
  expect(redondearDecimal(una, cuantas)).toEqual(una);
});

test.prop([numero, cifras])('el error relativo no pasa de su tope', (valor, cuantas) => {
  const error = absoluto(restar(redondearDecimal(valor, cuantas), valor));
  const tope = multiplicar(maximoErrorRelativo(cuantas), absoluto(valor));
  expect(comparar(error, tope)).toBeLessThanOrEqual(0);
});

test.prop([numero, numero, cifras])('no cambia el orden de dos números', (uno, otro, cuantas) => {
  const antes = comparar(uno, otro);
  const despues = comparar(redondearDecimal(uno, cuantas), redondearDecimal(otro, cuantas));
  expect([0, antes]).toContain(despues);
});

test.prop([fc.array(numero, { minLength: 2, maxLength: 12 }), fc.integer({ min: 3, max: 8 })])(
  'sumar en fila no se sale de la cota',
  (lista, cuantas) => {
    const exacta = lista.reduce(sumar, CERO);
    const calculada = lista.reduce((total, sumando) => redondearDecimal(sumar(total, sumando), cuantas));
    const total = lista.map(absoluto).reduce(sumar, CERO);
    const cota = cotaDeSumas(lista.length - 1, maximoErrorRelativo(cuantas));
    if (cota === null) throw new Error('Con tan pocos sumandos siempre hay cota');
    expect(comparar(absoluto(restar(calculada, exacta)), multiplicar(cota, total))).toBeLessThanOrEqual(0);
  },
);
