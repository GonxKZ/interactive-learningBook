import { describe, expect, it } from 'vitest';
import {
  aPatron,
  bitDe,
  cambiarAnchura,
  cambiarBit,
  cifraHexadecimal,
  enBinario,
  enDecimal,
  enHexadecimal,
  leer,
  leerEntero,
} from './representacion.ts';

describe('los bits de un patrón', () => {
  it('se cuentan desde la derecha', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((lugar) => bitDe(0b0100_1101, lugar))).toEqual([
      1, 0, 1, 1, 0, 0, 1, 0,
    ]);
  });

  it('llegan hasta el lugar 31 sin volverse negativos', () => {
    expect(bitDe(0xffff_ffff, 31)).toBe(1);
    expect(bitDe(0x7fff_ffff, 31)).toBe(0);
  });

  it('se cambian de uno en uno', () => {
    expect(cambiarBit(0b1000, 1)).toBe(0b1010);
    expect(cambiarBit(0b1010, 1)).toBe(0b1000);
    expect(cambiarBit(0, 31)).toBe(0x8000_0000);
  });
});

describe('leer un patrón', () => {
  it('sin signo da su valor', () => {
    expect(leer(0b1111_1011, 8, false)).toBe(251);
  });

  it('con signo le resta los casos que hay si empieza por 1', () => {
    expect(leer(0b1111_1011, 8, true)).toBe(-5);
    expect(leer(0b1000_0000, 8, true)).toBe(-128);
    expect(leer(0b0111_1111, 8, true)).toBe(127);
    expect(leer(0xffff_ffff, 32, true)).toBe(-1);
  });
});

describe('buscar el patrón de un número', () => {
  it('admite lo que cabe con signo o sin él', () => {
    expect(aPatron(-5, 8)).toBe(251);
    expect(aPatron(251, 8)).toBe(251);
    expect(aPatron(-128, 8)).toBe(128);
    expect(aPatron(255, 8)).toBe(255);
    expect(aPatron(0, 4)).toBe(0);
  });

  it('dice que no a lo que no cabe de ninguna de las dos maneras', () => {
    expect(aPatron(256, 8)).toBeNull();
    expect(aPatron(-129, 8)).toBeNull();
    expect(aPatron(2.5, 8)).toBeNull();
    expect(aPatron(Number.NaN, 8)).toBeNull();
  });
});

describe('cambiar la anchura', () => {
  it('con signo copia el bit de la izquierda', () => {
    expect(cambiarAnchura(0xfb, 8, 32, true)).toBe(0xffff_fffb);
    expect(cambiarAnchura(0x7b, 8, 16, true)).toBe(0x7b);
  });

  it('sin signo pone ceros', () => {
    expect(cambiarAnchura(0xfb, 8, 32, false)).toBe(0xfb);
  });

  it('al estrechar se queda con los bits bajos', () => {
    expect(cambiarAnchura(300, 32, 8, true)).toBe(44);
    expect(cambiarAnchura(300, 32, 8, false)).toBe(44);
  });

  it('un negativo que se queda sin bits encendidos es un cero corriente, no un menos cero', () => {
    expect(cambiarAnchura(0x8000, 16, 8, true)).toBe(0);
  });
});

describe('escribir un patrón', () => {
  it('en binario, por grupos de cuatro y con todos sus ceros', () => {
    expect(enBinario(0b100_1101, 8)).toBe('0100 1101');
    expect(enBinario(5, 4)).toBe('0101');
  });

  it('en hexadecimal, con una cifra por grupo', () => {
    expect(enHexadecimal(0x3bd5f, 32)).toBe('0x0003bd5f');
    expect(enHexadecimal(0x4d, 8)).toBe('0x4d');
  });

  it('con letras a partir del diez', () => {
    expect([9, 10, 15].map(cifraHexadecimal)).toEqual(['9', 'a', 'f']);
  });
});

describe('escribir un número para leerlo', () => {
  it('separa los millares a partir de cinco cifras, con un espacio que no se parte', () => {
    expect([0, 77, 1840, 65_536, 4_294_967_295].map(enDecimal)).toEqual([
      '0',
      '77',
      '1840',
      '65\u202F536',
      '4\u202F294\u202F967\u202F295',
    ]);
  });

  it('usa el signo menos de verdad', () => {
    expect([-5, -2_147_483_648].map(enDecimal)).toEqual(['−5', '−2\u202F147\u202F483\u202F648']);
  });
});

describe('leer un entero escrito a mano', () => {
  it('admite decimales, negativos, espacios entre las cifras y hexadecimal', () => {
    const casos: readonly (readonly [string, number])[] = [
      ['77', 77],
      ['−5', -5],
      [' -128 ', -128],
      ['245\u202F087', 245_087],
      ['0x3bd5f', 0x3bd5f],
      ['0XFB', 251],
    ];
    for (const [escrito, numero] of casos) expect(leerEntero(escrito), escrito).toBe(numero);
  });

  it('y no inventa un número con lo que no lo es', () => {
    for (const escrito of ['', '-', '0x', '7,5', '1e3', 'fb', '--5', '0x123456789', '5 a', '-0x5']) {
      expect(leerEntero(escrito), escrito).toBeNull();
    }
  });
});
