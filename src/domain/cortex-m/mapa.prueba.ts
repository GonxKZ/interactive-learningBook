import { describe, expect, it } from 'vitest';
import {
  aliasDelBit,
  bitDelAlias,
  DIRECCION_MAXIMA,
  enHexadecimal,
  leerDireccion,
  MAPA,
  ocupanteDe,
  regionDe,
  STM32F429,
} from './mapa.ts';

describe('el mapa del Cortex-M4', () => {
  it('reparte los 4 GiB en siete regiones seguidas', () => {
    expect(MAPA).toHaveLength(7);
    expect(MAPA[0]?.desde).toBe(0);
    expect(MAPA.at(-1)?.hasta).toBe(DIRECCION_MAXIMA);
    for (const [i, { desde }] of MAPA.entries()) {
      if (i > 0) expect(desde).toBe((MAPA[i - 1]?.hasta ?? 0) + 1);
    }
  });

  it.each([
    [0x00000000, 'codigo'],
    [0x1fffffff, 'codigo'],
    [0x20000000, 'sram'],
    [0x3fffffff, 'sram'],
    [0x40000000, 'perifericos'],
    [0x5fffffff, 'perifericos'],
    [0x60000000, 'ram-externa'],
    [0x9fffffff, 'ram-externa'],
    [0xa0000000, 'dispositivos-externos'],
    [0xdfffffff, 'dispositivos-externos'],
    [0xe0000000, 'bus-privado'],
    [0xe00fffff, 'bus-privado'],
    [0xe0100000, 'fabricante'],
    [0xffffffff, 'fabricante'],
  ])('la dirección %i está en la región %s', (direccion, id) => {
    expect(regionDe(direccion).id).toBe(id);
  });

  it('solo deja ejecutar instrucciones desde las regiones de memoria normal', () => {
    const conInstrucciones = MAPA.filter(({ ejecutable }) => ejecutable).map(({ id }) => id);
    expect(conInstrucciones).toEqual(['codigo', 'sram', 'ram-externa']);
    expect(conInstrucciones).toEqual(MAPA.filter(({ tipo }) => tipo === 'normal').map(({ id }) => id));
  });

  it('rechaza lo que no es una dirección de 32 bits', () => {
    expect(() => regionDe(-1)).toThrow(RangeError);
    expect(() => regionDe(2 ** 32)).toThrow(RangeError);
    expect(() => regionDe(0.5)).toThrow(RangeError);
  });
});

describe('el alias de un bit', () => {
  it('sale de la fórmula del manual de Arm, con sus cuatro ejemplos', () => {
    expect(aliasDelBit(0x200fffff, 0)).toBe(0x23ffffe0);
    expect(aliasDelBit(0x200fffff, 7)).toBe(0x23fffffc);
    expect(aliasDelBit(0x20000000, 0)).toBe(0x22000000);
    expect(aliasDelBit(0x20000000, 7)).toBe(0x2200001c);
  });

  it('cuenta los bits de una palabra del 0 al 31', () => {
    expect(aliasDelBit(0x20000100, 5)).toBe(0x22002014);
    expect(aliasDelBit(0x20000100, 13)).toBe(aliasDelBit(0x20000101, 5));
    expect(aliasDelBit(0x40020014, 5)).toBe(0x42400294);
  });

  it('no existe fuera del primer megabyte de la SRAM y de los periféricos', () => {
    expect(aliasDelBit(0x1fffffff, 0)).toBeNull();
    expect(aliasDelBit(0x20100000, 0)).toBeNull();
    expect(aliasDelBit(0x3fffffff, 0)).toBeNull();
    expect(aliasDelBit(0x40100000, 0)).toBeNull();
    expect(aliasDelBit(0x08000000, 0)).toBeNull();
  });

  it('tampoco si el bit se sale de la palabra', () => {
    expect(aliasDelBit(0x20000000, -1)).toBeNull();
    expect(aliasDelBit(0x20000000, 32)).toBeNull();
    expect(aliasDelBit(0x20000000, 1.5)).toBeNull();
    expect(aliasDelBit(0x200ffffd, 24)).toBeNull();
  });

  it('se deshace', () => {
    expect(bitDelAlias(0x42400294)).toEqual({ direccion: 0x40020014, bit: 5 });
    expect(bitDelAlias(0x22000000)).toEqual({ direccion: 0x20000000, bit: 0 });
    expect(bitDelAlias(0x23fffffc)).toEqual({ direccion: 0x200fffff, bit: 7 });
    expect(bitDelAlias(0x23ffffed)).toEqual({ direccion: 0x200fffff, bit: 3 });
  });

  it('solo hay alias en sus dos zonas', () => {
    expect(bitDelAlias(0x21ffffff)).toBeNull();
    expect(bitDelAlias(0x24000000)).toBeNull();
    expect(bitDelAlias(0x41ffffff)).toBeNull();
    expect(bitDelAlias(0x44000000)).toBeNull();
  });
});

describe('lo que hay dentro de un STM32F429', () => {
  it.each([
    [0x08000000, 'flash'],
    [0x081fffff, 'flash'],
    [0x20000000, 'memoria-sram'],
    [0x2002ffff, 'memoria-sram'],
    [0x40020000, 'puerto-a'],
    [0x400203ff, 'puerto-a'],
    [0xe000ed08, 'bloque-de-control'],
  ])('en %i contesta %s', (direccion, id) => {
    expect(ocupanteDe(STM32F429, direccion)?.id).toBe(id);
  });

  it.each([0x07ffffff, 0x08200000, 0x20030000, 0x30000000, 0x4001ffff, 0x40020400])(
    'en %i no contesta nadie de los que conoce el modelo',
    (direccion) => {
      expect(ocupanteDe(STM32F429, direccion)).toBeNull();
    },
  );
});

describe('leer y escribir direcciones', () => {
  it('las escribe con ocho cifras hexadecimales', () => {
    expect(enHexadecimal(0)).toBe('0x00000000');
    expect(enHexadecimal(0xe000ed08)).toBe('0xE000ED08');
  });

  it('lee hexadecimal, con prefijo o con cifras que solo pueden ser hexadecimales, y decimal', () => {
    expect(leerDireccion('0x20000000')).toBe(0x20000000);
    expect(leerDireccion(' 0XE000ed08 ')).toBe(0xe000ed08);
    expect(leerDireccion('536870912')).toBe(0x20000000);
    expect(leerDireccion('E000ED08')).toBe(0xe000ed08);
    expect(leerDireccion('0x2000 0100')).toBe(0x20000100);
  });

  it('devuelve null si no es una dirección de 32 bits', () => {
    for (const texto of ['', 'hola', '0x', '-4', '4294967296', '0x100000000', '1.5', '0x12g4']) {
      expect(leerDireccion(texto)).toBeNull();
    }
  });
});
