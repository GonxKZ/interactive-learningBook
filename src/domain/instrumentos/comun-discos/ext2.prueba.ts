import { describe, expect, test } from 'vitest';
import {
  bloquesDelInodo,
  bloqueOcupado,
  entradasDelBloque,
  estaEnUso,
  inodoDelDisco,
  leerDescriptor,
  leerSuperbloque,
  papelDelBloque,
  sitioDelInodo,
} from './ext2.ts';

describe('el superbloque y el descriptor', () => {
  test('dicen lo mismo que dumpe2fs', () => {
    expect(leerSuperbloque('sencillo')).toEqual({
      inodos: 32,
      bloques: 64,
      bloquesLibres: 33,
      inodosLibres: 18,
      bytesPorBloque: 4096,
      firma: 0xef53,
      bytesPorInodo: 256,
    });
    expect(leerDescriptor('sencillo')).toEqual({
      mapaDeBloques: 2,
      mapaDeInodos: 3,
      tablaDeInodos: 4,
      bloquesLibres: 33,
      inodosLibres: 18,
      directorios: 3,
    });
    expect(leerSuperbloque('con-enlaces').inodosLibres).toBe(17);
  });
});

describe('los inodos', () => {
  test('el inodo 1 empieza donde empieza la tabla y cada uno ocupa 256 bytes', () => {
    expect(sitioDelInodo('sencillo', 1)).toBe(16_384);
    expect(sitioDelInodo('sencillo', 2)).toBe(16_640);
    expect(sitioDelInodo('sencillo', 13)).toBe(19_456);
    expect(sitioDelInodo('sencillo', 17)).toBe(5 * 4096);
  });

  test('la raíz es un directorio con cuatro nombres', () => {
    expect(inodoDelDisco('sencillo', 2)).toEqual({
      numero: 2,
      tipo: 'directorio',
      permisos: 0o755,
      usuario: 1000,
      grupo: 1000,
      bytes: 4096,
      nombres: 4,
      sectores: 8,
      modificado: 1_700_000_000,
      directos: [6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      indirecto: 0,
      doble: 0,
      triple: 0,
      ruta: null,
    });
  });

  test('numeros.txt usa los doce punteros directos y el indirecto', () => {
    const inodo = inodoDelDisco('sencillo', 14);
    expect(inodo).toMatchObject({
      tipo: 'archivo',
      permisos: 0o644,
      bytes: 66_894,
      nombres: 1,
      sectores: 144,
    });
    expect(inodo.directos).toEqual([13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
    expect(inodo.indirecto).toBe(25);
    expect(inodo.doble).toBe(0);
  });

  test('un enlace simbólico corto guarda la ruta donde irían sus punteros', () => {
    expect(inodoDelDisco('con-enlaces', 15)).toMatchObject({
      tipo: 'enlace-simbolico',
      bytes: 16,
      nombres: 1,
      sectores: 0,
      ruta: 'apuntes/nota.txt',
      directos: [],
      indirecto: 0,
    });
  });

  test('un inodo sin estrenar no es de ningún tipo', () => {
    expect(inodoDelDisco('sencillo', 20)).toMatchObject({ tipo: 'libre', nombres: 0, bytes: 0 });
  });

  test('el enlace duro suma un nombre al mismo inodo', () => {
    expect(inodoDelDisco('sencillo', 13).nombres).toBe(1);
    expect(inodoDelDisco('con-enlaces', 13).nombres).toBe(2);
  });

  test('los bloques de un inodo, en orden y con el de punteros aparte', () => {
    expect(bloquesDelInodo('sencillo', 13)).toEqual({ datos: [12], punteros: [] });
    expect(bloquesDelInodo('sencillo', 11)).toEqual({ datos: [7, 8, 9, 10], punteros: [] });
    expect(bloquesDelInodo('sencillo', 14)).toEqual({
      datos: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30],
      punteros: [25],
    });
    expect(bloquesDelInodo('con-enlaces', 15)).toEqual({ datos: [], punteros: [] });
  });
});

describe('las entradas de un directorio', () => {
  test('la última se queda con lo que sobra del bloque', () => {
    expect(entradasDelBloque('sencillo', 11)).toEqual([
      { posicion: 45_056, inodo: 12, ocupa: 12, tipo: 2, nombre: '.' },
      { posicion: 45_068, inodo: 2, ocupa: 12, tipo: 2, nombre: '..' },
      { posicion: 45_080, inodo: 13, ocupa: 16, tipo: 1, nombre: 'nota.txt' },
      { posicion: 45_096, inodo: 14, ocupa: 4056, tipo: 1, nombre: 'numeros.txt' },
    ]);
  });

  test('la raíz del segundo disco tiene el enlace simbólico', () => {
    expect(
      entradasDelBloque('con-enlaces', 6).map(({ nombre, inodo, tipo }) => [nombre, inodo, tipo]),
    ).toEqual([
      ['.', 2, 2],
      ['..', 2, 2],
      ['lost+found', 11, 2],
      ['apuntes', 12, 2],
      ['hoy', 15, 7],
    ]);
  });

  test('un bloque reservado de lost+found es una entrada vacía que lo ocupa entero', () => {
    expect(entradasDelBloque('sencillo', 8)).toEqual([
      { posicion: 32_768, inodo: 0, ocupa: 4096, tipo: 0, nombre: '' },
    ]);
  });

  test('un bloque que no es de un directorio no se recorre sin fin', () => {
    expect(entradasDelBloque('sencillo', 40)).toEqual([]);
    expect(entradasDelBloque('sencillo', 12).length).toBeLessThanOrEqual(1);
  });
});

describe('los mapas de bits', () => {
  test('hay 31 bloques ocupados y 14 inodos', () => {
    const ocupados = Array.from({ length: 64 }, (_, n) => n).filter((n) => bloqueOcupado('sencillo', n));
    expect(ocupados).toEqual(Array.from({ length: 31 }, (_, n) => n));
    const enUso = Array.from({ length: 32 }, (_, n) => n + 1).filter((n) => estaEnUso('sencillo', n));
    expect(enUso).toEqual(Array.from({ length: 14 }, (_, n) => n + 1));
    expect(estaEnUso('con-enlaces', 15)).toBe(true);
    expect(estaEnUso('con-enlaces', 16)).toBe(false);
  });
});

describe('para qué sirve cada bloque', () => {
  test.each([
    [0, { clase: 'superbloque' }],
    [1, { clase: 'descriptor' }],
    [2, { clase: 'mapa-de-bloques' }],
    [3, { clase: 'mapa-de-inodos' }],
    [4, { clase: 'tabla', primero: 1, ultimo: 16 }],
    [5, { clase: 'tabla', primero: 17, ultimo: 32 }],
    [6, { clase: 'datos', inodo: 2, orden: 0 }],
    [8, { clase: 'datos', inodo: 11, orden: 1 }],
    [12, { clase: 'datos', inodo: 13, orden: 0 }],
    [24, { clase: 'datos', inodo: 14, orden: 11 }],
    [25, { clase: 'punteros', inodo: 14 }],
    [26, { clase: 'datos', inodo: 14, orden: 12 }],
    [31, { clase: 'libre' }],
    [63, { clase: 'libre' }],
  ] as const)('bloque %i', (bloque, papel) => {
    expect(papelDelBloque('sencillo', bloque)).toEqual(papel);
  });

  test('el mapa de bits y los inodos cuentan los mismos bloques', () => {
    for (const disco of ['sencillo', 'con-enlaces'] as const) {
      for (let n = 0; n < 64; n += 1) {
        expect(papelDelBloque(disco, n).clase === 'libre').toBe(!bloqueOcupado(disco, n));
      }
    }
  });
});
