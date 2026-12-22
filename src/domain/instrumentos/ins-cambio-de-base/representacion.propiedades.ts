import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  ANCHURAS,
  aPatron,
  bitDe,
  cambiarAnchura,
  cambiarBit,
  casos,
  enBinario,
  enHexadecimal,
  leer,
} from './representacion.ts';

const anchura = fc.constantFrom(...ANCHURAS);
const conPatron = anchura.chain((n) => fc.tuple(fc.constant(n), fc.integer({ min: 0, max: casos(n) - 1 })));

describe('propiedades de la representación', () => {
  it('el binario, el hexadecimal y el número son el mismo patrón', () => {
    fc.assert(
      fc.property(conPatron, ([n, patron]) => {
        expect(Number.parseInt(enBinario(patron, n).replaceAll(' ', ''), 2)).toBe(patron);
        expect(Number(enHexadecimal(patron, n))).toBe(patron);
        expect(enBinario(patron, n).replaceAll(' ', '')).toHaveLength(n);
      }),
    );
  });

  it('leer deshace lo que hace buscar el patrón, con signo y sin él', () => {
    fc.assert(
      fc.property(conPatron, fc.boolean(), ([n, patron], conSigno) => {
        expect(aPatron(leer(patron, n, conSigno), n)).toBe(patron);
      }),
    );
  });

  it('con signo, el bit de la izquierda pesa en negativo y los demás igual', () => {
    fc.assert(
      fc.property(conPatron, ([n, patron]) => {
        let suma = 0;
        for (let lugar = 0; lugar < n; lugar += 1) {
          suma += bitDe(patron, lugar) * (lugar === n - 1 ? -(2 ** lugar) : 2 ** lugar);
        }
        expect(leer(patron, n, true)).toBe(suma);
      }),
    );
  });

  it('ensanchar conserva el número que se leía', () => {
    fc.assert(
      fc.property(conPatron, anchura, fc.boolean(), ([n, patron], hasta, conSigno) => {
        fc.pre(hasta >= n);
        expect(leer(cambiarAnchura(patron, n, hasta, conSigno), hasta, conSigno)).toBe(
          leer(patron, n, conSigno),
        );
      }),
    );
  });

  it('estrechar es quedarse con el resto', () => {
    fc.assert(
      fc.property(conPatron, anchura, fc.boolean(), ([n, patron], hasta, conSigno) => {
        fc.pre(hasta <= n);
        expect(cambiarAnchura(patron, n, hasta, conSigno)).toBe(patron % casos(hasta));
      }),
    );
  });

  it('cambiar un bit dos veces no cambia nada, y una sola cambia ese y ningún otro', () => {
    fc.assert(
      fc.property(conPatron, fc.nat(), ([n, patron], salto) => {
        const lugar = salto % n;
        const otro = cambiarBit(patron, lugar);
        expect(cambiarBit(otro, lugar)).toBe(patron);
        for (let i = 0; i < n; i += 1) {
          expect(bitDe(otro, i) === bitDe(patron, i)).toBe(i !== lugar);
        }
      }),
    );
  });
});
