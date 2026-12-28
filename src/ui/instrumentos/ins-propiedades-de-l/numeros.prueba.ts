import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { A_MANO, abreviar, conOtroBit, elMasCercano, enElEje, losUnos, vecino } from './numeros.ts';

const MENOR = '-9223372036854775808';
const MAYOR = '9223372036854775807';
const enteros = fc.bigInt({ min: BigInt(MENOR), max: BigInt(MAYOR) });

describe('el eje', () => {
  it('va de un extremo al otro, y el cero cae en medio', () => {
    expect([MENOR, '0', MAYOR].map(enElEje)).toEqual([-1, 0, 1]);
  });

  it('separa el 1 y el −1 del cero, y no cambia el orden de ninguno', () => {
    expect(enElEje('1')).toBeGreaterThan(0.1);
    fc.assert(
      fc.property(enteros, enteros, (a, b) => {
        const [menor, mayor] = a < b ? [a, b] : [b, a];
        return enElEje(String(menor)) <= enElEje(String(mayor));
      }),
    );
  });
});

describe('elegir un número con el dedo', () => {
  it('están el cero, las potencias y los dos extremos, de menor a mayor', () => {
    expect(A_MANO).toHaveLength(129);
    expect([A_MANO.at(0), A_MANO[64], A_MANO.at(-1)]).toEqual([MENOR, '0', MAYOR]);
    expect(A_MANO.map(BigInt)).toEqual(A_MANO.map(BigInt).toSorted((a, b) => (a < b ? -1 : 1)));
  });

  it('en cada punto del eje se elige el que cae ahí', () => {
    for (const texto of A_MANO) expect(elMasCercano(enElEje(texto))).toBe(texto);
    expect(elMasCercano(-7)).toBe(MENOR);
  });

  it('se pasa de uno a otro, y en los extremos no se mueve', () => {
    expect([vecino('0', -1), vecino('0', 1), vecino('4', 1)]).toEqual(['-1', '1', '8']);
    expect([vecino(MENOR, -1), vecino(MAYOR, 1)]).toEqual([MENOR, MAYOR]);
  });
});

describe('escribir un número', () => {
  it.each([
    ['0', '0'],
    ['-12', '−12'],
    [MENOR, '−2⁶³'],
    [MAYOR, '2⁶³ − 1'],
    ['1024', '2¹⁰'],
    ['9007199254740993', '2⁵³ + 1'],
    ['9007199254740996', '2⁵³ + 2²'],
    ['-9007199254740993', '−9007199254740993'],
    ['1868', '1868'],
  ])('%s es %s', (texto, corto) => {
    expect(abreviar(texto)).toBe(corto);
  });
});

describe('los bits', () => {
  it('salen de mayor a menor, y con ellos se vuelve a hacer el número', () => {
    expect(losUnos('0')).toEqual([]);
    expect(losUnos('-10')).toEqual([3, 1]);
    fc.assert(
      fc.property(enteros, (n) => {
        const suma = losUnos(String(n)).reduce((total, bit) => total + 2n ** BigInt(bit), 0n);
        return suma === (n < 0n ? -n : n);
      }),
    );
  });

  it('al darle la vuelta a uno dos veces queda como estaba', () => {
    expect([conOtroBit('8', 3), conOtroBit('8', 0), conOtroBit('-8', 0)]).toEqual(['0', '9', '-9']);
    fc.assert(
      fc.property(enteros, fc.integer({ min: 0, max: 62 }), (n, bit) => {
        const otro = conOtroBit(String(n), bit);
        fc.pre(otro !== '0');
        return conOtroBit(otro, bit) === String(n);
      }),
    );
  });
});
