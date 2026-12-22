import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  binarioAgrupado,
  bitDe,
  cabe,
  decimal,
  hexadecimal,
  leer,
  leerConSigno,
  leerLiteral,
  mascara,
  maximo,
  minimo,
  patronDe,
  type Signo,
} from './bits.ts';

const anchuraArb = fc.constantFrom(8, 16, 32, 64);
const signoArb = fc.constantFrom<Signo>('con-signo', 'sin-signo');

describe('propiedades de los patrones de bits', () => {
  test.prop([anchuraArb, fc.bigInt({ min: -(1n << 70n), max: 1n << 70n })])(
    'patronDe cae siempre entre 0 y la máscara de la anchura',
    (anchura, valor) => {
      const patron = patronDe(valor, anchura);
      expect(patron >= 0n && patron <= mascara(anchura)).toBe(true);
      expect(patronDe(patron, anchura)).toBe(patron);
    },
  );

  test.prop([anchuraArb, signoArb, fc.bigInt({ min: 0n, max: (1n << 64n) - 1n })])(
    'leer siempre devuelve un valor que cabe en esa anchura y signo, y patronDe lo recupera',
    (anchura, signo, bruto) => {
      const patron = patronDe(bruto, anchura);
      const valor = leer(patron, anchura, signo);
      expect(cabe(valor, anchura, signo)).toBe(true);
      expect(valor >= minimo(anchura, signo) && valor <= maximo(anchura, signo)).toBe(true);
      expect(patronDe(valor, anchura)).toBe(patron);
    },
  );

  test.prop([anchuraArb, fc.bigInt({ min: 0n, max: (1n << 64n) - 1n })])(
    'en complemento a dos, la suma ponderada de bits coincide con leerConSigno',
    (anchura, bruto) => {
      const patron = patronDe(bruto, anchura);
      let suma = -BigInt(bitDe(patron, anchura - 1)) * (1n << BigInt(anchura - 1));
      for (let i = 0; i < anchura - 1; i += 1) {
        suma += BigInt(bitDe(patron, i)) * (1n << BigInt(i));
      }
      expect(leerConSigno(patron, anchura)).toBe(suma);
    },
  );

  test.prop([anchuraArb, fc.bigInt({ min: 0n, max: (1n << 64n) - 1n })])(
    'binarioAgrupado y hexadecimal se vuelven a leer con leerLiteral',
    (anchura, bruto) => {
      const patron = patronDe(bruto, anchura);
      expect(leerLiteral(`0b${binarioAgrupado(patron, anchura)}`)).toBe(patron);
      expect(leerLiteral(hexadecimal(patron, anchura))).toBe(patron);
    },
  );

  test.prop([fc.bigInt({ min: -(1n << 64n), max: 1n << 64n })])(
    'decimal se vuelve a leer igual con leerLiteral',
    (valor) => {
      expect(leerLiteral(decimal(valor))).toBe(valor);
    },
  );
});
