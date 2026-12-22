import { describe, expect, it } from 'vitest';
import { esMultiplo, hex, leerDireccion, tamano } from './direcciones.ts';

describe('hex', () => {
  it('escribe la dirección como en un depurador, sin ceros a la izquierda', () => {
    expect(hex(0n)).toBe('0x0');
    expect(hex(0x7f3a_1234_5678n)).toBe('0x7f3a12345678');
    expect(hex(255)).toBe('0xff');
  });
});

describe('leerDireccion', () => {
  it('acepta lo que un lector pega de un programa', () => {
    expect(leerDireccion('0x7f3a12345678')).toBe(0x7f3a_1234_5678n);
    expect(leerDireccion(' 7F3A_1234_5678 ')).toBe(0x7f3a_1234_5678n);
    expect(leerDireccion('ffffffffffffffff')).toBe(0xffff_ffff_ffff_ffffn);
  });
  it('rechaza lo que no es una dirección de 64 bits', () => {
    for (const mala of ['', '0x', 'hola', '0x1g', '1ffffffffffffffff', '-1']) {
      expect(leerDireccion(mala)).toBeNull();
    }
  });
});

describe('tamano', () => {
  it('usa la unidad que da un número entero', () => {
    expect(tamano(512)).toBe('512 B');
    expect(tamano(4096)).toBe('4 KiB');
    expect(tamano(72 * 4096)).toBe('288 KiB');
    expect(tamano(2 ** 21)).toBe('2 MiB');
    expect(tamano(3 * 2 ** 30)).toBe('3 GiB');
    expect(tamano(2 ** 48)).toBe('256 TiB');
  });
});

describe('esMultiplo', () => {
  it('mira solo los bits bajos', () => {
    expect(esMultiplo(0x20_0000n, 21)).toBe(true);
    expect(esMultiplo(0x20_1000n, 21)).toBe(false);
    expect(esMultiplo(0x20_1000n, 12)).toBe(true);
  });
});
