import { describe, expect, it } from 'vitest';
import { EN_C, TIPOS, permisoEnC } from './tipos.ts';
import type { Tipo } from './tipos.ts';

const pueden = (efectivo: Tipo): readonly Tipo[] =>
  TIPOS.filter((acceso) => permisoEnC(efectivo, acceso).permitido);

it('cada tipo se llama como se escribe en C, y no hay dos con el mismo nombre', () => {
  expect(TIPOS.map((tipo) => EN_C[tipo])).toEqual([
    'int',
    'unsigned',
    'long',
    'long long',
    'short',
    'char',
    'signed char',
    'unsigned char',
    'float',
    'double',
    'int *',
    'struct caja',
    'struct ajena',
    'real_libre',
  ]);
});

describe('con qué tipos deja la norma de C acceder a un objeto', () => {
  it('a un int, con int, unsigned, una struct que lo contenga y los tres tipos carácter', () => {
    expect(pueden('int')).toEqual([
      'int',
      'unsigned',
      'char',
      'signed-char',
      'unsigned-char',
      'caja',
      'real-libre',
    ]);
  });

  it('a un float, con float, la struct que contiene un float y los tipos carácter', () => {
    expect(pueden('float')).toEqual(['char', 'signed-char', 'unsigned-char', 'float', 'ajena', 'real-libre']);
  });

  it('a un unsigned char no se accede como int, aunque al revés sí se pueda', () => {
    expect(permisoEnC('unsigned-char', 'int').permitido).toBe(false);
    expect(permisoEnC('int', 'unsigned-char').permitido).toBe(true);
  });

  it('a una struct que empieza por un int se llega como int, porque el objeto es su primer miembro', () => {
    expect(permisoEnC('caja', 'int')).toEqual({ permitido: true, motivo: 'es-su-miembro' });
    expect(permisoEnC('caja', 'float').permitido).toBe(false);
  });

  it('una struct con un int vale para un unsigned, que solo se distingue en el signo', () => {
    expect(permisoEnC('unsigned', 'caja')).toEqual({ permitido: true, motivo: 'lo-contiene' });
  });

  it('dos structs con miembros distintos no sirven la una para la otra', () => {
    expect(permisoEnC('caja', 'ajena').permitido).toBe(false);
  });

  it('el atributo libra a quien accede, y el objeto sigue siendo un float corriente', () => {
    expect(permisoEnC('real-libre', 'int').permitido).toBe(false);
    expect(permisoEnC('real-libre', 'float').permitido).toBe(true);
  });

  it('long y long long miden lo mismo en x86-64 y siguen siendo tipos distintos', () => {
    expect(permisoEnC('long', 'long-long').permitido).toBe(false);
    expect(permisoEnC('long-long', 'long').permitido).toBe(false);
  });

  it.each([
    ['int', 'int', 'mismo-tipo'],
    ['int', 'unsigned', 'solo-cambia-el-signo'],
    ['unsigned', 'int', 'solo-cambia-el-signo'],
    ['int', 'caja', 'lo-contiene'],
    ['float', 'ajena', 'lo-contiene'],
    ['int', 'unsigned-char', 'caracter'],
    ['int', 'real-libre', 'extension'],
    ['int', 'float', 'ninguno'],
  ] as const)('de %s como %s, el motivo es «%s»', (efectivo, acceso, motivo) => {
    expect(permisoEnC(efectivo, acceso).motivo).toBe(motivo);
  });

  it('cada tipo tiene permiso sobre sí mismo', () => {
    for (const tipo of TIPOS) expect(permisoEnC(tipo, tipo).motivo).toBe('mismo-tipo');
  });
});
