import { describe, expect, it } from 'vitest';

import { disponerStructRust, tablaDyn } from './rust.ts';

describe('disponerStructRust, con el reparto de rustc para tipos numéricos', () => {
  it('reordena los campos de más a menos alineados para no dejar huecos', () => {
    const disposicion = disponerStructRust([
      { nombre: 'a', tipo: 'u8' },
      { nombre: 'b', tipo: 'u64' },
      { nombre: 'c', tipo: 'u16' },
    ]);
    expect(disposicion.campos.map(({ nombre, desplazamiento }) => [nombre, desplazamiento])).toEqual([
      ['b', 0],
      ['c', 8],
      ['a', 10],
    ]);
    expect(disposicion).toMatchObject({ tamano: 16, alineacion: 8 });
  });

  it('respeta el orden escrito entre campos igual de alineados', () => {
    const disposicion = disponerStructRust([
      { nombre: 'ancho', tipo: 'f64' },
      { nombre: 'alto', tipo: 'f64' },
    ]);
    expect(disposicion.campos.map(({ nombre }) => nombre)).toEqual(['ancho', 'alto']);
    expect(disposicion.tamano).toBe(16);
  });

  it('da tamaño cero y alineación uno a un struct sin campos', () => {
    expect(disponerStructRust([])).toEqual({ campos: [], tamano: 0, alineacion: 1 });
  });
});

describe('tablaDyn', () => {
  it('pone delante cómo destruir, el tamaño y la alineación, y después los métodos del rasgo', () => {
    const disposicion = disponerStructRust([{ nombre: 'r', tipo: 'f64' }]);
    expect(tablaDyn(disposicion, false, ['area', 'nombre'])).toEqual([
      { tipo: 'destruir', hace: false },
      { tipo: 'tamano', valor: 8 },
      { tipo: 'alineacion', valor: 8 },
      { tipo: 'metodo', metodo: 'area' },
      { tipo: 'metodo', metodo: 'nombre' },
    ]);
  });
});
