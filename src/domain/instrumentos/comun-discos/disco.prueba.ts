import { describe, expect, test } from 'vitest';
import { BYTES_DEL_DISCO, byteDelDisco, numeroDelDisco, textoDelDisco } from './disco.ts';

describe('los bytes de los dos discos', () => {
  test('hola empieza en el byte 49 152', () => {
    expect(textoDelDisco('sencillo', 49_152, 5)).toBe('hola\n');
  });

  test('un número se lee con el byte de menor peso delante', () => {
    expect(byteDelDisco('sencillo', 1024 + 56)).toBe(0x53);
    expect(byteDelDisco('sencillo', 1024 + 57)).toBe(0xef);
    expect(numeroDelDisco('sencillo', 1024 + 56, 2)).toBe(0xef53);
    expect(numeroDelDisco('sencillo', 1024, 4)).toBe(32);
  });

  test('un número de cuatro bytes con el último bit a uno no sale negativo', () => {
    expect(numeroDelDisco('sencillo', 8200, 4)).toBe(0xffff_ffff);
  });

  test('numeros.txt cuenta del 1 al 13 000 y deja a cero lo que le sobra al bloque 30', () => {
    expect(textoDelDisco('sencillo', 13 * 4096, 12)).toBe('1\n2\n3\n4\n5\n6\n');
    expect(textoDelDisco('sencillo', 24 * 4096 + 4090, 6)).toBe('10043\n');
    expect(textoDelDisco('sencillo', 26 * 4096, 6)).toBe('10044\n');
    expect(textoDelDisco('sencillo', 30 * 4096 + 66_894 - 16 * 4096 - 6, 6)).toBe('13000\n');
    expect(byteDelDisco('sencillo', 30 * 4096 + 66_894 - 16 * 4096)).toBe(0);
  });

  test('entre los datos de numeros.txt está su bloque de punteros', () => {
    expect([0, 4, 8, 12, 16, 20].map((d) => numeroDelDisco('sencillo', 25 * 4096 + d, 4))).toEqual([
      26, 27, 28, 29, 30, 0,
    ]);
  });

  test('el segundo disco cambia el mapa de inodos y conserva lo demás', () => {
    expect(byteDelDisco('sencillo', 12_289)).toBe(0x3f);
    expect(byteDelDisco('con-enlaces', 12_289)).toBe(0x7f);
    expect(textoDelDisco('con-enlaces', 20_008, 16)).toBe('apuntes/nota.txt');
    expect(textoDelDisco('con-enlaces', 49_152, 5)).toBe('hola\n');
  });

  test('fuera del disco no hay bytes', () => {
    expect(byteDelDisco('sencillo', BYTES_DEL_DISCO - 1)).toBe(0);
    expect(byteDelDisco('sencillo', BYTES_DEL_DISCO)).toBe(0);
    expect(byteDelDisco('sencillo', -1)).toBe(0);
  });
});
