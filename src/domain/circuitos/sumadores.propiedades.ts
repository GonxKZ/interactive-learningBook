import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { BIBLIOTECA } from './biblioteca.ts';
import { abrirHastaPuertas, evaluadorDe, ordenar } from './puertas.ts';
import { DISENOS, sumadorDe } from './sumadores.ts';
import type { Bit } from './conduccion.ts';

const N = 64;
const palabra = fc.bigInt({ min: 0n, max: 2n ** 64n - 1n });
const bit = fc.constantFrom<Bit>(0, 1);

const enBits = (letra: string, valor: bigint): Record<string, Bit> =>
  Object.fromEntries(
    Array.from({ length: N }, (_, i) => [`${letra}${i}`, ((valor >> BigInt(i)) & 1n) === 1n ? 1 : 0]),
  );

describe.each(DISENOS)('el sumador de 64 bits en %s', (diseno) => {
  const orden = ordenar(abrirHastaPuertas(sumadorDe(diseno, N), BIBLIOTECA));
  if (orden === null) throw new Error('el sumador vuelve sobre sí mismo');
  const sumar = evaluadorDe(orden);

  test.prop([palabra, palabra, bit], { numRuns: casos(60) })(
    'da lo mismo que la suma de enteros exactos',
    (a, b, entra) => {
      const bits = sumar({ ...enBits('a', a), ...enBits('b', b), entra });
      const suma = [...Array.from({ length: N }, (_, i) => bits[`s${i}`]), bits['sale']].reduce<bigint>(
        (total, cifra, i) => total + (BigInt(cifra ?? 9) << BigInt(i)),
        0n,
      );
      expect(suma).toBe(a + b + BigInt(entra));
    },
  );
});
