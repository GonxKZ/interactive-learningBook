import { describe, expect, test } from 'vitest';
import { buscar, encontradas, VACIO } from './buscar.ts';
import type { Programa } from './buscar.ts';

const con = (hay: Partial<Programa['hay']>, mas: Partial<Omit<Programa, 'hay'>> = {}): Programa => ({
  hay: { ...VACIO, ...hay },
  argumento: 'punto',
  llamada: 'suelta',
  ...mas,
});
/** Los sitios en los que se mira, en orden, y lo que se decide en medio. */
const camino = (programa: Programa): readonly string[] =>
  buscar(programa).map((paso) =>
    paso.tipo === 'barrera'
      ? paso.cierra === null
        ? 'sigue'
        : `se para: ${paso.cierra}`
      : `${paso.lugar}${paso.hay === 'nada' ? '' : '!'}`,
  );

describe('de dentro afuera', () => {
  test('se para en el primer sitio en el que está', () => {
    expect(camino(con({ espacio: 'funcion', global: 'funcion' }, { argumento: 'entero' }))).toEqual([
      'bloque',
      'clase',
      'base',
      'espacio!',
      'sigue',
    ]);
  });

  test('si está en la clase, no se mira en la base', () => {
    expect(camino(con({ clase: 'funcion', base: 'funcion' }))).toEqual([
      'bloque',
      'clase!',
      'se para: metodo',
    ]);
  });

  test('con `::` delante solo se mira en el espacio global', () => {
    expect(
      camino(con({ bloque: 'funcion', global: 'funcion', tipo: 'funcion' }, { llamada: 'global' })),
    ).toEqual(['global!', 'se para: apellido']);
  });
});

describe('por el argumento', () => {
  test('se añade lo que haya en el espacio del tipo, y sus amigas', () => {
    const programa = con({ espacio: 'funcion', tipo: 'funcion', amiga: 'funcion' });
    expect(camino(programa).slice(-3)).toEqual(['sigue', 'tipo!', 'amiga!']);
    expect(encontradas(programa)).toEqual(['espacio', 'tipo', 'amiga']);
  });

  test('también si la primera no ha dado con nada', () => {
    expect(encontradas(con({ amiga: 'funcion' }))).toEqual(['amiga']);
  });

  test.each(['punto', 'vector', 'puntero'] as const)('con un %s se llega a `geo`', (argumento) => {
    expect(encontradas(con({ tipo: 'funcion', amiga: 'funcion' }, { argumento }))).toEqual(['tipo', 'amiga']);
  });

  test('un `int` no es de ningún espacio de nombres', () => {
    expect(encontradas(con({ tipo: 'funcion', amiga: 'funcion' }, { argumento: 'entero' }))).toEqual([]);
  });

  test.each([
    ['un método', { clase: 'funcion' }, 'metodo'],
    ['un método de la base', { base: 'funcion' }, 'metodo'],
    ['una función declarada en el bloque', { bloque: 'funcion' }, 'del-bloque'],
    ['una variable', { global: 'variable' }, 'no-es-funcion'],
  ] as const)('no se hace si la primera ha dado con %s', (_, hay, porque) => {
    const programa = con({ ...hay, tipo: 'funcion' });
    expect(camino(programa).at(-1)).toBe(`se para: ${porque}`);
    expect(encontradas(programa)).toHaveLength(1);
  });

  test('ni si el nombre va entre paréntesis', () => {
    const programa = con({ espacio: 'funcion', tipo: 'funcion' }, { llamada: 'parentesis' });
    expect(camino(programa).at(-1)).toBe('se para: parentesis');
    expect(encontradas(programa)).toEqual(['espacio']);
  });
});
