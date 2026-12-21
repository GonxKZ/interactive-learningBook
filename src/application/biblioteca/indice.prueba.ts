import { describe, expect, it } from 'vitest';
import { SEIS_OBRAS } from './_pruebas/catalogos.ts';
import { posicionesDe } from './conjunto.ts';
import { entreAnios, indexar } from './indice.ts';

const indice = indexar(SEIS_OBRAS);

describe('índice del explorador', () => {
  it('sabe cuántas obras hay y qué se puede pedir', () => {
    expect(indice.tamano).toBe(6);
    expect(indice.universo.anios).toEqual({ desde: 1936, hasta: 2020 });
    expect(indice.universo.opciones.ruta).toEqual(['1', '2']);
    expect(indice.universo.opciones.carpeta).toEqual(['01', '12', '16', '17']);
  });

  it('cada opción es el conjunto de sus obras', () => {
    expect(posicionesDe(indice.facetas.carpeta.conjuntos[1] ?? new Uint32Array())).toEqual([1, 2, 3]);
    expect(posicionesDe(indice.facetas.ruta.conjuntos[1] ?? new Uint32Array())).toEqual([0, 3, 5]);
    expect(indice.facetas.ruta.secuencias[1]).toEqual([5, 3, 0]);
  });

  it('busca en el título, los autores y los dos años, ya plegados', () => {
    expect(indice.textos[3]).toBe('ambito y vida util\nedward tomasz napierala\n2020\n2024');
    expect(indice.textos[4]).toBe(
      'design patterns\nerich gamma\nrichard helm\nralph johnson\njohn vlissides\n1994\n1994',
    );
  });

  it('elige las obras de un intervalo de años, con los dos extremos dentro', () => {
    expect(posicionesDe(entreAnios(indice, { desde: 1978, hasta: 1994 }))).toEqual([1, 2, 4]);
    expect(posicionesDe(entreAnios(indice, { desde: 1936, hasta: 1936 }))).toEqual([0]);
    expect(posicionesDe(entreAnios(indice, { desde: 2020, hasta: 2020 }))).toEqual([3]);
    expect(posicionesDe(entreAnios(indice, { desde: 1995, hasta: 2006 }))).toEqual([]);
  });

  it('un intervalo que se sale del catálogo se recorta', () => {
    expect(posicionesDe(entreAnios(indice, { desde: 1900, hasta: 1950 }))).toEqual([0]);
    expect(posicionesDe(entreAnios(indice, { desde: 2010, hasta: 2100 }))).toEqual([3]);
    expect(posicionesDe(entreAnios(indice, { desde: 2050, hasta: 2100 }))).toEqual([]);
    expect(posicionesDe(entreAnios(indice, { desde: 1800, hasta: 1900 }))).toEqual([]);
  });

  it('tiene preparados los cuatro órdenes', () => {
    expect([...indice.ordenes.lectura]).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...indice.ordenes.anio]).toEqual([0, 1, 2, 4, 5, 3]);
    expect([...indice.ordenes['anio-desc']]).toEqual([3, 5, 4, 2, 1, 0]);
    expect([...indice.ordenes.titulo]).toEqual([3, 5, 4, 0, 1, 2]);
  });

  it('a igual año ordena por título, y a igual título por año', () => {
    const empatado = indexar({
      ...SEIS_OBRAS,
      obras: {
        ...SEIS_OBRAS.obras,
        titulos: ['B', 'A', 'B', 'A', 'C', 'C'],
        aniosOriginales: [2000, 2000, 1990, 1990, 1990, 1980],
      },
    });
    expect([...empatado.ordenes.anio]).toEqual([5, 3, 2, 4, 1, 0]);
    expect([...empatado.ordenes['anio-desc']]).toEqual([1, 0, 3, 2, 4, 5]);
    expect([...empatado.ordenes.titulo]).toEqual([3, 1, 2, 0, 5, 4]);
  });

  it('ordena los títulos como una persona: los números en su orden y sin mirar tildes ni mayúsculas', () => {
    const conNumeros = indexar({
      ...SEIS_OBRAS,
      obras: {
        ...SEIS_OBRAS.obras,
        titulos: ['Ch. 10', 'Ch. 9', 'Arbol', 'árbol', 'Ch. 9', 'ÁRBOL'],
        aniosOriginales: [2000, 2000, 2000, 1990, 2010, 1980],
      },
    });
    // Los tres «árbol» comparten puesto y van por año; los dos «Ch. 9», también.
    expect([...conNumeros.ordenes.titulo]).toEqual([5, 3, 2, 1, 4, 0]);
  });

  it('cuenta cuántas obras se publicaron cada año, para el fondo de la gráfica', () => {
    expect(indice.totalPorAnio).toHaveLength(2020 - 1936 + 1);
    expect(indice.totalPorAnio[0]).toBe(1);
    expect(indice.totalPorAnio[1978 - 1936]).toBe(1);
    expect(indice.totalPorAnio[1979 - 1936]).toBe(0);
    expect(indice.totalPorAnio.reduce((a, b) => a + b, 0)).toBe(6);
  });

  it('un catálogo vacío da un índice vacío que no falla', () => {
    const vacio = indexar({
      anios: { desde: 0, hasta: 0 },
      opciones: {
        carpeta: [],
        tipo: [],
        nivel: [],
        acceso: [],
        licencia: [],
        tema: [],
        ruta: [],
        capitulo: [],
      },
      miembros: {
        carpeta: [],
        tipo: [],
        nivel: [],
        acceso: [],
        licencia: [],
        tema: [],
        ruta: [],
        capitulo: [],
      },
      obras: { ids: [], carpetas: [], titulos: [], autores: [], anios: [], aniosOriginales: [] },
    });
    expect(vacio.tamano).toBe(0);
    expect(posicionesDe(entreAnios(vacio, { desde: 0, hasta: 0 }))).toEqual([]);
    expect(vacio.totalPorAnio).toEqual([0]);
  });
});
