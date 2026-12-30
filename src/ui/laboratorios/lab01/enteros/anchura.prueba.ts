import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { leer, mascara, patronDe } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { ConfiguracionDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import { ANCHURAS, conAnchura } from './anchura.ts';

const resta: ConfiguracionDeEnteros = {
  anchura: 8,
  operacion: 'add',
  a: 0x05n,
  b: 0xfbn,
  signoA: 'con-signo',
  signoB: 'con-signo',
};

const numeros = ({ a, b, anchura, signoA, signoB }: ConfiguracionDeEnteros): readonly bigint[] => [
  leer(a, anchura, signoA),
  leer(b, anchura, signoB),
];

const signos = fc.constantFrom('con-signo', 'sin-signo');

describe('cambiar los bits del registro', () => {
  it('−5 sigue siendo −5 con 16 bits, y 251 sigue siendo 251', () => {
    expect(conAnchura(resta, 16)).toEqual({ ...resta, anchura: 16, b: 0xfffbn });
    const sinSigno = { ...resta, signoB: 'sin-signo' } as const;
    expect(conAnchura(sinSigno, 16)).toEqual({ ...sinSigno, anchura: 16 });
  });

  it('de 64 bits no se ensancha, y de 8 no se recorta', () => {
    expect(conAnchura({ ...resta, operacion: 'movsx' }, 64).anchura).toBe(32);
    expect(conAnchura({ ...resta, operacion: 'truncar' }, 8).anchura).toBe(16);
  });

  test.prop([
    fc.constantFrom(...ANCHURAS),
    fc.constantFrom(...ANCHURAS),
    fc.bigInt({ min: 0n, max: mascara(64) }),
    signos,
  ])(
    'al ensanchar, el número es el mismo; al estrechar, se quedan los bits de abajo',
    (de, a, bits, signo) => {
      const antes = { ...resta, anchura: de, a: patronDe(bits, de), signoA: signo };
      const luego = conAnchura(antes, a);
      if (a >= de) expect(numeros(luego)).toEqual(numeros(antes));
      else expect(luego.a).toBe(patronDe(bits, a));
    },
  );
});
