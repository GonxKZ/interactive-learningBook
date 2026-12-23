import { describe, expect, it } from 'vitest';
import { cuantasPaginas, cuantosAccesos, leerAcceso, nombreDe, seguidosEnLaPagina } from './recorrido.ts';
import type { Recorrido } from './recorrido.ts';

const seguido: Recorrido = { forma: 'array', enteros: 2048, paso: 1, vueltas: 1 };
const saltando: Recorrido = { forma: 'array', enteros: 3 * 1024, paso: 1024, vueltas: 2 };
const porFilas: Recorrido = { forma: 'matriz', filas: 3, ancho: 1024, columnas: 2, orden: 'por-filas' };
const porColumnas: Recorrido = { ...porFilas, orden: 'por-columnas' };

const todos = (recorrido: Recorrido) =>
  Array.from({ length: cuantosAccesos(recorrido) }, (_, numero) => leerAcceso(recorrido, numero));

describe('un array', () => {
  it('se lee entero en cada vuelta', () => {
    expect(cuantosAccesos(seguido)).toBe(2048);
    expect(cuantosAccesos(saltando)).toBe(6);
  });

  it('lee también el último trozo cuando el paso no es divisor', () => {
    expect(cuantosAccesos({ forma: 'array', enteros: 10, paso: 4, vueltas: 1 })).toBe(3);
  });

  it('cambia de página cada 1024 enteros', () => {
    expect(leerAcceso(seguido, 0)).toEqual({ nombre: 'v[0]', pagina: 0, byte: 0 });
    expect(leerAcceso(seguido, 1023)).toEqual({ nombre: 'v[1023]', pagina: 0, byte: 4092 });
    expect(leerAcceso(seguido, 1024)).toEqual({ nombre: 'v[1024]', pagina: 1, byte: 0 });
  });

  it('vuelve al principio al acabar una vuelta', () => {
    expect(todos(saltando).map(({ pagina }) => pagina)).toEqual([0, 1, 2, 0, 1, 2]);
  });
});

describe('una matriz', () => {
  it('por filas agota una fila antes de pasar a la siguiente', () => {
    expect(todos(porFilas).map(({ nombre }) => nombre)).toEqual([
      'a[0][0]',
      'a[0][1]',
      'a[1][0]',
      'a[1][1]',
      'a[2][0]',
      'a[2][1]',
    ]);
  });

  it('por columnas baja por todas las filas antes de pasar a la columna siguiente', () => {
    expect(todos(porColumnas).map(({ nombre }) => nombre)).toEqual([
      'a[0][0]',
      'a[1][0]',
      'a[2][0]',
      'a[0][1]',
      'a[1][1]',
      'a[2][1]',
    ]);
  });

  it('guarda cada fila a continuación de la anterior', () => {
    expect(leerAcceso(porColumnas, 1)).toEqual({ nombre: 'a[1][0]', pagina: 1, byte: 0 });
    expect(leerAcceso(porColumnas, 4)).toEqual({ nombre: 'a[1][1]', pagina: 1, byte: 4 });
  });
});

describe('las lecturas seguidas en una página', () => {
  it('llegan hasta el final de la página', () => {
    expect(seguidosEnLaPagina(seguido, 0)).toBe(1024);
    expect(seguidosEnLaPagina(seguido, 1)).toBe(1023);
    expect(seguidosEnLaPagina(seguido, 1023)).toBe(1);
  });

  it('no pasan del final del recorrido', () => {
    expect(seguidosEnLaPagina({ forma: 'array', enteros: 5, paso: 1, vueltas: 1 }, 2)).toBe(3);
    expect(seguidosEnLaPagina(seguido, 2048)).toBe(0);
  });

  it('son una sola cuando cada lectura cae en otra página', () => {
    expect(seguidosEnLaPagina(porColumnas, 0)).toBe(1);
    expect(seguidosEnLaPagina(porFilas, 0)).toBe(2);
  });
});

describe('las páginas que se leen', () => {
  it.each([
    [seguido, 2],
    [saltando, 3],
    [{ ...seguido, enteros: 2049 }, 3],
    [{ ...seguido, enteros: 1 }, 1],
    [porFilas, 3],
    [{ ...porFilas, ancho: 512 }, 2],
    [{ ...porFilas, ancho: 1023, filas: 2, columnas: 2 }, 2],
  ] as const)('de %j, %i', (recorrido, cuantas) => {
    expect(cuantasPaginas(recorrido)).toBe(cuantas);
    const leidas = todos(recorrido).map(({ pagina }) => pagina);
    expect(Math.max(...leidas)).toBe(cuantas - 1);
  });

  it('cada entero se llama como en C', () => {
    expect(nombreDe(seguido, 1024)).toBe('v[1024]');
    expect(nombreDe(porFilas, 1024 + 7)).toBe('a[1][7]');
    expect(nombreDe({ ...porFilas, ancho: 512 }, 1024)).toBe('a[2][0]');
  });
});
