import { describe, expect, it } from 'vitest';
import { bytesDistintos, contar, lineasTocadas, sumarCuentas } from './memoria.ts';
import type { Acceso } from './memoria.ts';

const lee = (direccion: number, bytes: number, salto = false): Acceso => ({
  tipo: 'lectura',
  direccion,
  bytes,
  salto,
});
const escribe = (direccion: number, bytes: number): Acceso => ({
  tipo: 'escritura',
  direccion,
  bytes,
  salto: false,
});

describe('las líneas que toca una lista de accesos', () => {
  it('cuenta una vez cada línea, aunque se toque varias veces, y las da en orden', () => {
    expect(lineasTocadas([lee(200, 4), lee(8, 4), lee(130, 4), lee(12, 4)], 64)).toEqual([0, 2, 3]);
  });

  it('un acceso que cruza el final de una línea toca también la siguiente', () => {
    expect(lineasTocadas([lee(60, 8)], 64)).toEqual([0, 1]);
    expect(lineasTocadas([lee(60, 4)], 64)).toEqual([0]);
  });

  it('depende del tamaño de línea', () => {
    expect(lineasTocadas([lee(0, 4), lee(40, 4)], 64)).toEqual([0]);
    expect(lineasTocadas([lee(0, 4), lee(40, 4)], 32)).toEqual([0, 1]);
  });

  it('sin accesos no toca ninguna', () => {
    expect(lineasTocadas([], 64)).toEqual([]);
  });
});

describe('los bytes que se usan de verdad', () => {
  it('cuenta una vez los bytes que se leen o escriben varias veces', () => {
    expect(bytesDistintos([lee(0, 4), escribe(0, 4), lee(2, 4), lee(100, 1)])).toBe(7);
  });
});

describe('las cuentas de una operación', () => {
  it('salen de los accesos, de las comparaciones y de los fallos que diga la caché', () => {
    const accesos = [lee(0x40, 4), lee(0x1000, 4, true), escribe(0x44, 4), lee(0x2000, 8, true)];
    expect(contar(accesos, { comparaciones: 3, fallos: 2 }, 64)).toEqual({
      comparaciones: 3,
      fallos: 2,
      lecturas: 3,
      escrituras: 1,
      saltos: 2,
      lineas: 3,
      bytesUtiles: 20,
      bytesTraidos: 192,
    });
  });

  it('se suman campo a campo', () => {
    const una = contar([lee(0, 4)], { comparaciones: 1, fallos: 1 }, 64);
    const otra = contar([lee(64, 8, true), escribe(64, 8)], { comparaciones: 2, fallos: 0 }, 64);
    expect(sumarCuentas(una, otra)).toEqual({
      comparaciones: 3,
      fallos: 1,
      lecturas: 2,
      escrituras: 1,
      saltos: 1,
      lineas: 2,
      bytesUtiles: 12,
      bytesTraidos: 128,
    });
  });
});
