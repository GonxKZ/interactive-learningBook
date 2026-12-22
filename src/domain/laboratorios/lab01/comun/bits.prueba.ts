import { describe, expect, it } from 'vitest';
import {
  binarioAgrupado,
  bitDe,
  cabe,
  decimal,
  hexadecimal,
  leerConSigno,
  leerLiteral,
  mascara,
  maximo,
  minimo,
  patronDe,
  potenciaDeDos,
} from './bits.ts';

describe('los patrones de bits', () => {
  it('la máscara de n bits tiene n unos', () => {
    expect(mascara(8)).toBe(255n);
    expect(mascara(16)).toBe(65_535n);
    expect(mascara(64)).toBe(18_446_744_073_709_551_615n);
  });

  it('un valor se guarda como el patrón que le toca en el círculo de 2ⁿ posiciones', () => {
    expect(patronDe(-1n, 8)).toBe(255n);
    expect(patronDe(256n, 8)).toBe(0n);
    expect(patronDe(-129n, 8)).toBe(127n);
    expect(patronDe(-2_147_483_648n, 32)).toBe(2_147_483_648n);
  });

  it('con signo, el bit más alto pesa −2ⁿ⁻¹', () => {
    expect(leerConSigno(0x7fn, 8)).toBe(127n);
    expect(leerConSigno(0x80n, 8)).toBe(-128n);
    expect(leerConSigno(0xffn, 8)).toBe(-1n);
    expect(leerConSigno(0xfffbn, 16)).toBe(-5n);
    expect(leerConSigno(0x8000_0000n, 32)).toBe(-2_147_483_648n);
    expect(leerConSigno(0xffff_ffff_ffff_ffffn, 64)).toBe(-1n);
  });

  it('lee un bit suelto', () => {
    expect(bitDe(0b1010n, 0)).toBe(0);
    expect(bitDe(0b1010n, 1)).toBe(1);
    expect(bitDe(0b1010n, 3)).toBe(1);
    expect(bitDe(0b1010n, 4)).toBe(0);
  });

  it('los extremos de cada lectura', () => {
    expect([minimo(8, 'con-signo'), maximo(8, 'con-signo')]).toEqual([-128n, 127n]);
    expect([minimo(8, 'sin-signo'), maximo(8, 'sin-signo')]).toEqual([0n, 255n]);
    expect([minimo(32, 'con-signo'), maximo(32, 'con-signo')]).toEqual([-2_147_483_648n, 2_147_483_647n]);
  });

  it('dice si un valor cabe en una lectura', () => {
    expect(cabe(127n, 8, 'con-signo')).toBe(true);
    expect(cabe(128n, 8, 'con-signo')).toBe(false);
    expect(cabe(-128n, 8, 'con-signo')).toBe(true);
    expect(cabe(-129n, 8, 'con-signo')).toBe(false);
    expect(cabe(255n, 8, 'sin-signo')).toBe(true);
    expect(cabe(256n, 8, 'sin-signo')).toBe(false);
    expect(cabe(-1n, 8, 'sin-signo')).toBe(false);
  });
});

describe('cómo se escriben', () => {
  it('en binario, de cuatro en cuatro', () => {
    expect(binarioAgrupado(0x7fn, 8)).toBe('0111 1111');
    expect(binarioAgrupado(1n, 16)).toBe('0000 0000 0000 0001');
    expect(binarioAgrupado(0n, 8)).toBe('0000 0000');
  });

  it('en hexadecimal, con mayúsculas y de cuatro en cuatro a partir de 32 bits', () => {
    expect(hexadecimal(0x7fn, 8)).toBe('0x7F');
    expect(hexadecimal(0x5n, 8)).toBe('0x05');
    expect(hexadecimal(0xfffbn, 16)).toBe('0xFFFB');
    expect(hexadecimal(0xffff_fffbn, 32)).toBe('0xFFFF FFFB');
    expect(hexadecimal(1n, 64)).toBe('0x0000 0000 0000 0001');
  });

  it('en decimal, con espacio fino desde cinco cifras y el signo menos de verdad', () => {
    expect(decimal(0n)).toBe('0');
    expect(decimal(127n)).toBe('127');
    expect(decimal(1024n)).toBe('1024');
    expect(decimal(9999n)).toBe('9999');
    expect(decimal(10_000n)).toBe('10\u202F000');
    expect(decimal(65_536n)).toBe('65\u202F536');
    expect(decimal(2_147_483_648n)).toBe('2\u202F147\u202F483\u202F648');
    expect(decimal(-5n)).toBe('−5');
    expect(decimal(-2_147_483_648n)).toBe('−2\u202F147\u202F483\u202F648');
    expect(decimal(-4096n)).toBe('−4096');
  });
});

describe('leer lo que escribe el lector', () => {
  it('acepta decimales con signo', () => {
    expect(leerLiteral('127')).toBe(127n);
    expect(leerLiteral('-1')).toBe(-1n);
    expect(leerLiteral('−1')).toBe(-1n);
    expect(leerLiteral('+5')).toBe(5n);
    expect(leerLiteral(' 42 ')).toBe(42n);
  });

  it('acepta hexadecimal y binario con su prefijo, y separadores de millares', () => {
    expect(leerLiteral('0x7f')).toBe(127n);
    expect(leerLiteral('0X7F')).toBe(127n);
    expect(leerLiteral('-0x80')).toBe(-128n);
    expect(leerLiteral('0b1010')).toBe(10n);
    expect(leerLiteral('0b1111 1011')).toBe(251n);
    expect(leerLiteral('0xFFFF FFFF')).toBe(4_294_967_295n);
    expect(leerLiteral('2.147.483.648')).toBe(2_147_483_648n);
    expect(leerLiteral('2 147 483 648')).toBe(2_147_483_648n);
    expect(leerLiteral('2\u202F147\u202F483\u202F648')).toBe(2_147_483_648n);
    expect(leerLiteral('−65\u00A0536')).toBe(-65_536n);
    expect(leerLiteral('1_000')).toBe(1000n);
  });

  it('rechaza lo que no es un entero', () => {
    for (const texto of [
      '',
      ' ',
      'hola',
      '1,5',
      '0x',
      '0b2',
      '--1',
      '12a',
      '0xG',
      '.5',
      '5.',
      '1..2',
      '1234.567',
      '1.234 567',
      '12 34',
      '1.000x',
      'x0x1',
      '0x7F y',
      'x0b1',
      '0b1 y',
    ]) {
      expect(leerLiteral(texto), texto).toBeNull();
    }
  });
});

describe('potenciaDeDos', () => {
  it.each([
    [8, '2⁸'],
    [0, '2⁰'],
    [-126, '2⁻¹²⁶'],
    [1023, '2¹⁰²³'],
  ])('escribe 2 elevado a %d como %s', (exponente, texto) => {
    expect(potenciaDeDos(exponente)).toBe(texto);
  });
});
