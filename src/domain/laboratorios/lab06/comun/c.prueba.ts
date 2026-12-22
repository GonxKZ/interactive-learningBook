import { describe, expect, it } from 'vitest';

import { alinear, disponerStruct } from './c.ts';

describe('alinear', () => {
  it('sube al siguiente múltiplo y deja quieto lo que ya lo es', () => {
    expect(alinear(13, 8)).toBe(16);
    expect(alinear(16, 8)).toBe(16);
    expect(alinear(0, 4)).toBe(0);
  });
});

describe('disponerStruct, con las reglas de la ABI de System V para x86-64', () => {
  it('coloca cada campo en el primer desplazamiento libre con su alineación', () => {
    const disposicion = disponerStruct([
      { nombre: 'a', tipo: 'char' },
      { nombre: 'b', tipo: 'double' },
      { nombre: 'c', tipo: 'int' },
    ]);
    expect(disposicion.campos.map((campo) => [campo.nombre, campo.desplazamiento, campo.tamano])).toEqual([
      ['a', 0, 1],
      ['b', 8, 8],
      ['c', 16, 4],
    ]);
    expect(disposicion.tamano).toBe(24);
    expect(disposicion.alineacion).toBe(8);
  });

  it('redondea el tamaño a un múltiplo de la alineación del campo más exigente', () => {
    const disposicion = disponerStruct([
      { nombre: 'n', tipo: 'int' },
      { nombre: 'c', tipo: 'char' },
    ]);
    expect(disposicion.tamano).toBe(8);
    expect(disposicion.alineacion).toBe(4);
    expect(disposicion.tamanoDeDatos).toBe(5);
  });

  it('da a un puntero ocho bytes alineados a ocho', () => {
    const disposicion = disponerStruct([
      { nombre: 'ops', tipo: 'puntero' },
      { nombre: 'r', tipo: 'double' },
    ]);
    expect(disposicion.campos.map((campo) => campo.desplazamiento)).toEqual([0, 8]);
    expect(disposicion.tamano).toBe(16);
  });

  it('da a cada tipo el tamaño de la tabla de tipos escalares', () => {
    const tamanos = (['char', 'short', 'int', 'long', 'float', 'double', 'puntero'] as const).map(
      (tipo) => disponerStruct([{ nombre: 'x', tipo }]).tamano,
    );
    expect(tamanos).toEqual([1, 2, 4, 8, 4, 8, 8]);
  });
});
