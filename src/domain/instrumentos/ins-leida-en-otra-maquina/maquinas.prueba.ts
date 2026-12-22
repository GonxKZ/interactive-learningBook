import { describe, expect, test } from 'vitest';
import {
  bytesDe,
  decir,
  disposicionDe,
  enElFormato,
  leerDe,
  MAQUINAS,
  PUNTO,
  valeLoMismo,
} from './maquinas.ts';
import type { IdMaquina } from './maquinas.ts';

const tramos = (id: IdMaquina): readonly (string | number)[][] =>
  disposicionDe(MAQUINAS[id]).tramos.map(({ miembro, desde, bytes }) => [miembro ?? 'relleno', desde, bytes]);

describe('dónde pone cada máquina los campos', () => {
  test.each<IdMaquina>(['x86-64', 'aarch64', 's390x'])('en %s ocupa 24 bytes', (id) => {
    expect(tramos(id)).toEqual([
      ['color', 0, 1],
      ['relleno', 1, 7],
      ['x', 8, 8],
      ['id', 16, 8],
    ]);
    expect(disposicionDe(MAQUINAS[id]).bytes).toBe(24);
  });

  test('en i386 el double se conforma con un múltiplo de 4 y long mide la mitad', () => {
    expect(tramos('i386')).toEqual([
      ['color', 0, 1],
      ['relleno', 1, 3],
      ['x', 4, 8],
      ['id', 12, 4],
    ]);
    expect(disposicionDe(MAQUINAS.i386).bytes).toBe(16);
  });

  test('en un formato con los campos seguidos no hay relleno', () => {
    expect(enElFormato.tramos.map(({ miembro, desde, bytes }) => [miembro, desde, bytes])).toEqual([
      ['color', 0, 1],
      ['x', 1, 8],
      ['id', 9, 8],
    ]);
    expect(enElFormato.bytes).toBe(17);
  });
});

describe('los bytes de un valor', () => {
  test('1,5 y 258, con el byte de menos peso delante y detrás', () => {
    expect(bytesDe(PUNTO.x, 8, 'pequeño')).toEqual([0, 0, 0, 0, 0, 0, 0xf8, 0x3f]);
    expect(bytesDe(PUNTO.x, 8, 'grande')).toEqual([0x3f, 0xf8, 0, 0, 0, 0, 0, 0]);
    expect(bytesDe(PUNTO.id, 4, 'pequeño')).toEqual([2, 1, 0, 0]);
    expect(bytesDe(PUNTO.id, 8, 'grande')).toEqual([0, 0, 0, 0, 0, 0, 1, 2]);
    expect(bytesDe(PUNTO.color, 1, 'grande')).toEqual([0x72]);
  });

  test('leerlos con el mismo orden devuelve el valor', () => {
    for (const orden of ['pequeño', 'grande'] as const) {
      expect(leerDe(bytesDe(PUNTO.x, 8, orden), 'double', orden)).toEqual(PUNTO.x);
      expect(leerDe(bytesDe(PUNTO.id, 8, orden), 'long', orden)).toEqual(PUNTO.id);
      expect(leerDe(bytesDe(PUNTO.color, 1, orden), 'char', orden)).toEqual(PUNTO.color);
    }
  });

  test('leerlos con el orden contrario da otro número', () => {
    const alReves = leerDe(bytesDe(PUNTO.id, 8, 'pequeño'), 'long', 'grande');
    expect(alReves).toEqual({ tipo: 'long', valor: '144396663052566528' });
    expect(valeLoMismo(alReves, PUNTO.id)).toBe(false);
  });
});

describe('cómo se dice un valor', () => {
  test('los números, con coma y con las cifras de tres en tres', () => {
    expect(decir(PUNTO.color)).toBe('`r`');
    expect(decir(PUNTO.x)).toBe('1,5');
    expect(decir(PUNTO.id)).toBe('258');
    expect(decir({ tipo: 'long', valor: '1073217536' })).toBe('1\u202f073\u202f217\u202f536');
    expect(decir({ tipo: 'long', valor: '1000' })).toBe('1000');
  });

  test('un double diminuto, en notación científica', () => {
    expect(decir({ tipo: 'double', valor: 3.14e-319 })).toBe('3,14 · 10⁻³¹⁹');
    expect(decir({ tipo: 'double', valor: 0 })).toBe('0');
    expect(decir({ tipo: 'double', valor: 2e30 })).toBe('2 · 10³⁰');
    expect(decir({ tipo: 'double', valor: Number.NaN })).toBe('NaN');
    expect(decir({ tipo: 'double', valor: Infinity })).toBe('infinito');
    expect(decir({ tipo: 'double', valor: -Infinity })).toBe('menos infinito');
    expect(decir({ tipo: 'double', valor: -123456.5 })).toBe('−123\u202f457');
    expect(decir({ tipo: 'long', valor: '-9223372036854775808' })).toBe(
      '−9\u202f223\u202f372\u202f036\u202f854\u202f775\u202f808',
    );
  });

  test('una letra que no se puede imprimir, por su byte', () => {
    expect(decir({ tipo: 'char', valor: 0 })).toBe('el byte `00`');
  });
});
