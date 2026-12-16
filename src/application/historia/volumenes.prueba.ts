import { describe, expect, it } from 'vitest';
import { CARPETAS } from '#dominio/compartido/identificadores.ts';
import { VOLUMENES_DEL_LIBRO } from './volumenes.ts';

describe('los volúmenes del libro', () => {
  it('son los ocho, en orden, con el nombre que les dan sus planes', () => {
    expect(VOLUMENES_DEL_LIBRO.map(({ numero, nombre }) => [numero, nombre])).toEqual([
      [1, 'Silicio'],
      [2, 'Sistema'],
      [3, 'Lenguajes'],
      [4, 'C y C++'],
      [5, 'Entornos'],
      [6, 'Rendimiento'],
      [7, 'Sistemas'],
      [8, 'GPU'],
    ]);
  });

  it('cubren cada carpeta de la biblioteca una sola vez, salvo las fuentes de origen', () => {
    const cubiertas = VOLUMENES_DEL_LIBRO.flatMap(({ carpetas }) => carpetas);
    expect([...cubiertas].sort()).toEqual(CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen'));
  });
});
