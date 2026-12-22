import { describe, expect, test } from 'vitest';
import { corto, decodificar, exacto, redondear, vecino } from './coma-flotante.ts';
import { leerDecimal } from './decimal.ts';
import { FLOTANTES } from './formatos.ts';
import type { TipoFlotante } from './formatos.ts';

const patron = (tipo: TipoFlotante, escrito: string): string => {
  const decimal = leerDecimal(escrito);
  if (decimal === null) throw new Error(`«${escrito}» no se lee`);
  const formato = FLOTANTES[tipo];
  return redondear(decimal, formato)
    .toString(16)
    .padStart((1 + formato.exponente + formato.fraccion) / 4, '0');
};

describe('redondear', () => {
  test.each([
    ['float32', '0.1', '3dcccccd'],
    ['float32', '3.14159265358979', '40490fdb'],
    ['float32', '1', '3f800000'],
    ['float32', '-2.5', 'c0200000'],
    ['float32', '16777217', '4b800000'],
    ['float32', '16777219', '4b800002'],
    ['float64', '0.1', '3fb999999999999a'],
    ['float64', '0.3', '3fd3333333333333'],
    ['float64', '9007199254740993', '4340000000000000'],
    ['float16', '0.1', '2e66'],
    ['float16', '65504', '7bff'],
    ['bfloat16', '0.1', '3dcd'],
    ['bfloat16', '3.14159', '4049'],
  ] as const)('en %s, %s es 0x%s', (tipo, escrito, hexadecimal) => {
    expect(patron(tipo, escrito)).toBe(hexadecimal);
  });

  test('un empate va al que acaba en 0', () => {
    // 2049 y 2051 caen justo en medio de dos float16.
    expect(patron('float16', '2049')).toBe(patron('float16', '2048'));
    expect(patron('float16', '2051')).toBe(patron('float16', '2052'));
    // Una pizca por encima del empate ya sube.
    expect(patron('float16', '2049.0000000000000000001')).toBe(patron('float16', '2050'));
  });

  test('lo que pasa del mayor se guarda como infinito, y el empate con él también', () => {
    expect(patron('float16', '65519.99')).toBe('7bff');
    expect(patron('float16', '65520')).toBe('7c00');
    expect(patron('float32', '-1e39')).toBe('ff800000');
    expect(patron('float64', '1e999999999')).toBe('7ff0000000000000');
  });

  test('lo que queda por debajo del menor se guarda como cero, con su signo', () => {
    expect(patron('float32', '1e-46')).toBe('00000000');
    expect(patron('float32', '-1e-46')).toBe('80000000');
    expect(patron('float64', '1e-999999999')).toBe('0000000000000000');
    expect(patron('float64', '-0')).toBe('8000000000000000');
  });

  test('los subnormales usan el último exponente y pasan al primer normal sin salto', () => {
    expect(patron('float32', '1e-45')).toBe('00000001');
    expect(patron('float16', '6.1e-5')).toBe('03ff');
    expect(patron('float16', '6.103515625e-5')).toBe('0400');
    // Redondear hacia arriba el mayor subnormal da el menor normal.
    expect(patron('float16', '6.1032e-5')).toBe('0400');
  });
});

describe('decodificar', () => {
  const clase = (tipo: TipoFlotante, bits: bigint) => decodificar(bits, FLOTANTES[tipo]);

  test('separa signo, exponente guardado y fracción', () => {
    expect(clase('float32', 0xbdcccccdn)).toEqual({
      clase: 'normal',
      negativo: true,
      guardado: 123,
      fraccion: 0x4ccccdn,
      mantisa: 0xcccccdn,
      exponente: -27,
    });
  });

  test('el cero y los subnormales no llevan el 1 delante', () => {
    expect(clase('float16', 0n)).toMatchObject({ clase: 'cero', mantisa: 0n, exponente: -24 });
    expect(clase('float16', 0x8000n)).toMatchObject({ clase: 'cero', negativo: true });
    expect(clase('float16', 1n)).toMatchObject({ clase: 'subnormal', mantisa: 1n, exponente: -24 });
    expect(clase('float16', 0x0400n)).toMatchObject({ clase: 'normal', mantisa: 1024n, exponente: -24 });
  });

  test('con el exponente lleno, la fracción distingue el infinito de lo que no es un número', () => {
    expect(clase('bfloat16', 0x7f80n)).toMatchObject({ clase: 'infinito', negativo: false });
    expect(clase('bfloat16', 0xff80n)).toMatchObject({ clase: 'infinito', negativo: true });
    expect(clase('bfloat16', 0x7fc0n)).toMatchObject({ clase: 'nan' });
    expect(clase('bfloat16', 0x7f81n)).toMatchObject({ clase: 'nan' });
  });
});

describe('corto', () => {
  test.each([
    ['float32', 0x3dcccccdn, '0.1'],
    ['float64', 0x3fb999999999999an, '0.1'],
    ['float64', 0x3fd3333333333334n, '0.30000000000000004'],
    ['float16', 0x2e66n, '0.1'],
    ['bfloat16', 0x4049n, '3.14'],
    ['float32', 0x42c80000n, '100'],
    ['float32', 0x4b800000n, '16777216'],
    ['float32', 1n, '1e-45'],
    ['float64', 1n, '5e-324'],
    ['float32', 0x80000000n, '-0'],
    ['float32', 0n, '0'],
    ['float32', 0x7f7fffffn, '3.4028235e+38'],
    ['float32', 0xff800000n, '-Infinity'],
    ['float32', 0x7f800000n, 'Infinity'],
    ['float32', 0xffc00000n, 'NaN'],
    ['float32', 0x3f7fffffn, '0.99999994'],
    ['float16', 0x7bffn, '65500'],
    // 18,625 está justo en medio de 18,62 y 18,63, que valen los dos: como printf, el que acaba en par.
    ['float16', 0xcca8n, '-18.62'],
    ['float32', 0x4a3a1f11n, '3049412.2'],
  ] as const)('en %s, 0x%x se escribe %s', (tipo, bits, escrito) => {
    expect(corto(bits, FLOTANTES[tipo])).toBe(escrito);
  });
});

describe('exacto', () => {
  test.each([
    [0xcccccdn, -27, '0.100000001490116119384765625'],
    [1n, -1, '0.5'],
    [3n, 0, '3'],
    [10n, 0, '10'],
    [5n, -1, '2.5'],
    [0n, -24, '0'],
    [1n, -20, '9.5367431640625e-7'],
    [1n, -19, '0.0000019073486328125'],
    [1n, 69, '590295810358705651712'],
    [1n, 70, '1.180591620717411303424e+21'],
  ])('%i × 2^%i es %s', (mantisa, exponente, escrito) => {
    expect(exacto(mantisa, exponente, 60)).toBe(escrito);
  });

  test('con más cifras de las pedidas, corta y lo dice', () => {
    expect(exacto(0x1999999999999an, -56, 20)).toBe('0.10000000000000000555…');
    expect(exacto(1n, -149, 5)).toBe('1.4012…e-45');
    expect(exacto(1n, 60, 5)).toBe('1.1529…e+18');
    // Justas no se cortan.
    expect(exacto(5n, -3, 3)).toBe('0.625');
  });
});

describe('vecino', () => {
  const de = (bits: bigint, sentido: 1 | -1) => vecino(bits, FLOTANTES.float16, sentido);

  test('el siguiente y el anterior siguen el orden de los números, también al cambiar de signo', () => {
    expect(de(0x3c00n, 1)).toBe(0x3c01n);
    expect(de(0x3c00n, -1)).toBe(0x3bffn);
    expect(de(0xbc00n, 1)).toBe(0xbbffn);
    expect(de(0xbc00n, -1)).toBe(0xbc01n);
    expect(de(0n, -1)).toBe(0x8001n);
    expect(de(0x8000n, 1)).toBe(1n);
    expect(de(0x8001n, 1)).toBe(0n);
    expect(de(1n, -1)).toBe(0n);
  });

  test('después del mayor viene el infinito, y después de él, nada', () => {
    expect(de(0x7bffn, 1)).toBe(0x7c00n);
    expect(de(0x7c00n, 1)).toBeNull();
    expect(de(0xfc00n, -1)).toBeNull();
    expect(de(0xfc00n, 1)).toBe(0xfbffn);
    expect(de(0x7e00n, 1)).toBeNull();
    expect(de(0xfe00n, -1)).toBeNull();
  });
});
