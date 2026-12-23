import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { binary32, redondear, valorDeOrden } from '#dominio/numeros/formato.ts';
import { CERO, comparar, multiplicar, potenciaDeDos, racional, sumar } from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';
import { fmaf } from './contraida.ts';

/** Un `float` como entero · 2^exponente, con los exponentes cerca unos de otros para que las sumas se estorben. */
const flotante = fc
  .tuple(fc.integer({ min: -(2 ** 24), max: 2 ** 24 }), fc.integer({ min: -40, max: 4 }))
  .map(([entero, exponente]) => ({
    numero: entero * 2 ** exponente,
    exacto: multiplicar(racional(BigInt(entero)), potenciaDeDos(exponente)),
  }));

/** Lo mismo, con pocos bits: así el resultado cae a menudo justo entre dos `float`. */
const corto = fc
  .tuple(fc.constantFrom(-1, 1), fc.integer({ min: -60, max: 0 }), fc.integer({ min: 0, max: 23 }))
  .map(([signo, exponente, otro]) => {
    const entero = signo * (1 + 2 ** otro);
    return {
      numero: entero * 2 ** exponente,
      exacto: multiplicar(racional(BigInt(entero)), potenciaDeDos(exponente)),
    };
  });

function redondeado(exacto: Racional): number {
  const { negativo, orden } = redondear(binary32, exacto, 'al-par');
  const valor = valorDeOrden(binary32, orden) ?? CERO;
  const numero = Number(valor.n) / Number(valor.d);
  return negativo ? -numero : numero;
}

test.prop([fc.oneof(flotante, corto), fc.oneof(flotante, corto), fc.oneof(flotante, corto)], {
  numRuns: 5000,
})('fmaf es el float más cercano al valor exacto de a · b + c', (a, b, c) => {
  const exacto = sumar(multiplicar(a.exacto, b.exacto), c.exacto);
  const suyo = fmaf(a.numero, b.numero, c.numero);
  if (comparar(exacto, CERO) === 0) expect(suyo === 0).toBe(true);
  else expect(suyo).toBe(redondeado(exacto));
});
