import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  clave,
  comparar,
  deClave,
  deTexto,
  dividir,
  escribir,
  multiplicar,
  parteEntera,
  racional,
  restar,
  sumar,
} from './racional.ts';

const racionales = fc
  .tuple(fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }), fc.bigInt({ min: 1n, max: 10n ** 12n }))
  .map(([n, d]) => racional(n, d));
const decimales = fc
  .tuple(fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }), fc.nat(5))
  .map(([n, k]) => racional(n, 10n ** BigInt(k)));

describe('leyes de los racionales', () => {
  test.prop([racionales, racionales])('restar deshace la suma', (a, b) => {
    expect(restar(sumar(a, b), b)).toEqual(a);
  });

  test.prop([racionales, racionales])('dividir deshace el producto', (a, b) => {
    fc.pre(b.n !== 0n);
    expect(dividir(multiplicar(a, b), b)).toEqual(a);
  });

  test.prop([racionales, racionales])('el orden es el del signo de la resta', (a, b) => {
    const { n } = restar(a, b);
    expect(comparar(a, b)).toBe(n === 0n ? 0 : n < 0n ? -1 : 1);
  });

  test.prop([racionales])('la parte entera no pasa del número y le falta menos de uno', (a) => {
    const entera = racional(parteEntera(a));
    expect(comparar(entera, a)).not.toBe(1);
    expect(comparar(a, sumar(entera, racional(1n)))).toBe(-1);
  });

  test.prop([racionales])('la clave no pierde nada', (a) => {
    expect(deClave(clave(a))).toEqual(a);
  });

  test.prop([decimales])('un decimal corto se escribe entero y se vuelve a leer', (a) => {
    const texto = escribir(a, 20);
    expect(texto).not.toContain('…');
    if (!texto.includes('·')) expect(deTexto(texto)).toEqual(a);
  });
});
