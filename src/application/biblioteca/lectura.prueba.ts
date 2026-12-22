import { describe, expect, it } from 'vitest';
import { obra } from './_pruebas/obras.ts';
import { NIVELES_EN_ORDEN, ordenDeLectura } from './lectura.ts';

const requiere = (...ids: string[]) => ids.map((id) => ({ clase: 'obra' as const, id }));

describe('orden de lectura recomendado', () => {
  it('va de lo introductorio a lo que se consulta', () => {
    const obras = [
      obra({ id: 'b', nivel: 'avanzado', anio: 1990 }),
      obra({ id: 'a', nivel: 'introductorio', anio: 2000 }),
      obra({ id: 'c', nivel: 'consulta', anio: 1980 }),
      obra({ id: 'd', nivel: 'intermedio', anio: 1970 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['a', 'd', 'b', 'c']);
  });

  it('dentro de un nivel, por el año en que se publicó primero, después por la edición', () => {
    const obras = [
      obra({ id: 'x', anioOriginal: 2001, anio: 2001 }),
      obra({ id: 'y', anioOriginal: 1999, anio: 2020 }),
      obra({ id: 'z', anioOriginal: 1999, anio: 2005 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['z', 'y', 'x']);
  });

  it('a igual año, por título, con los números en su orden y sin mirar tildes ni mayúsculas', () => {
    const obras = [
      obra({ id: 'diez', titulo: 'Pieces, Ch. 10' }),
      obra({ id: 'nueve', titulo: 'Pieces, Ch. 9' }),
      obra({ id: 'arbol', titulo: 'Árboles' }),
      obra({ id: 'base', titulo: 'arboles' }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['arbol', 'base', 'nueve', 'diez']);
  });

  it('lo que una obra pide leer antes va antes, aunque sea más difícil', () => {
    const obras = [
      obra({ id: 'w', nivel: 'introductorio', prerrequisitos: requiere('p') }),
      obra({ id: 'p', nivel: 'avanzado', anio: 1990 }),
      obra({ id: 'q', nivel: 'avanzado', anio: 1980 }),
      obra({ id: 'r', nivel: 'intermedio', anio: 1970 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['r', 'q', 'p', 'w']);
  });

  it('en cuanto se ha leído lo que pedía, la obra sale antes que las de su nivel', () => {
    const obras = [
      obra({ id: 'p', nivel: 'intermedio', anio: 1990 }),
      obra({ id: 'w', nivel: 'introductorio', prerrequisitos: requiere('p') }),
      obra({ id: 'q', nivel: 'intermedio', anio: 2010 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['p', 'w', 'q']);
  });

  it('ignora lo que se pide fuera del grupo, los saberes, las carpetas y a sí misma', () => {
    const obras = [
      obra({
        id: 'a',
        anio: 2010,
        prerrequisitos: [
          ...requiere('fuera', 'a'),
          { clase: 'saber', texto: 'C++ básico' },
          { clase: 'carpeta', id: '01_fundamentos_calculo_y_maquina' },
        ],
      }),
      obra({ id: 'b', anio: 2020 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['a', 'b']);
  });

  it('un círculo de requisitos se rompe por la que iría antes', () => {
    const obras = [
      obra({ id: 'b', anio: 1995, prerrequisitos: requiere('a') }),
      obra({ id: 'a', anio: 1990, prerrequisitos: requiere('b') }),
      obra({ id: 'c', nivel: 'avanzado', anio: 1900 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['a', 'b', 'c']);
  });

  it('pedir la original de una copia es pedir la copia', () => {
    const obras = [
      obra({ id: 'w', anio: 1990, prerrequisitos: requiere('original') }),
      obra({ id: 'copia', copiaDe: 'original', anio: 2000 }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['copia', 'w']);
  });

  it('pedir una copia es pedir su original', () => {
    const obras = [
      obra({ id: 'w', anio: 1990, prerrequisitos: requiere('copia') }),
      obra({ id: 'original', anio: 2000 }),
    ];
    const original = (id: string) => (id === 'copia' ? 'original' : id);
    expect(ordenDeLectura(obras, original)).toEqual(['original', 'w']);
  });

  it('con el original y su copia en el mismo grupo, pedir el original es pedir el original', () => {
    const obras = [
      obra({ id: 'a', nivel: 'introductorio' }),
      obra({ id: 'b', copiaDe: 'a', nivel: 'avanzado' }),
      obra({ id: 'w', nivel: 'intermedio', prerrequisitos: requiere('a') }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['a', 'w', 'b']);
  });

  it('dos obras iguales en todo salen siempre en el mismo orden, el de su identificador', () => {
    const iguales = [obra({ id: 'b', titulo: 'Notas' }), obra({ id: 'a', titulo: 'Notas' })];
    expect(ordenDeLectura(iguales)).toEqual(['a', 'b']);
    expect(ordenDeLectura(iguales.toReversed())).toEqual(['a', 'b']);
  });

  it('una obra que se pide a sí misma no estorba a las que la piden a ella', () => {
    const obras = [
      obra({ id: 'b', anio: 1980, prerrequisitos: requiere('a') }),
      obra({ id: 'a', anio: 1990, prerrequisitos: requiere('a') }),
    ];
    expect(ordenDeLectura(obras)).toEqual(['a', 'b']);
  });

  it('nombra los cuatro niveles, de lo más fácil a lo que se consulta', () => {
    expect(NIVELES_EN_ORDEN).toEqual(['introductorio', 'intermedio', 'avanzado', 'consulta']);
  });

  it('sin obras no hay orden', () => {
    expect(ordenDeLectura([])).toEqual([]);
  });
});
