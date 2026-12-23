import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, test } from 'vitest';
import { paradas } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/lectura.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/lectura.ts';
import {
  abanico,
  byteEn,
  centroDe,
  centroDelPuntero,
  conTamano,
  leerBytes,
  lugarEn,
  tramosDe,
} from './geometria.ts';

const GRANDE: Configuracion = { bytesPorBloque: 4096, tamano: 1024 ** 3, posicion: 500_000_000 };

test('los punteros del inodo van de izquierda a derecha en sus dos renglones', () => {
  expect([0, 7, 8, 11, 12, 13, 14].map(centroDelPuntero)).toEqual([62.5, 937.5, 50, 350, 500, 700, 900]);
});

describe('en cada bloque del camino se señala lo que se sigue', () => {
  test('un puntero en los de punteros y un byte en el de los datos', () => {
    const camino = paradas(GRANDE);
    expect(camino.map(({ bloque }) => bloque)).toEqual(['doble', 'doble-118', 'trozo-122070']);
    expect(camino.map((_, lugar) => lugarEn(GRANDE, camino, lugar))).toEqual([
      { orden: 118, total: 1024 },
      { orden: 202, total: 1024 },
      { orden: 1280, total: 4096 },
    ]);
  });

  test('y el abanico sale de él', () => {
    expect(centroDe({ orden: 511.5, total: 1024 })).toBe(500);
    expect(abanico(500)).toBe('M500 0L1 100M500 0L999 100');
  });
});

describe('el archivo entero', () => {
  test('dice qué parte se alcanza con cada clase de puntero', () => {
    expect(tramosDe({ tamano: 4096, bytesPorBloque: 4096 })).toEqual([
      { con: 'directos', desde: 0, hasta: 1000 },
    ]);
    expect(tramosDe({ tamano: 24 * 4096, bytesPorBloque: 4096 })).toEqual([
      { con: 'directos', desde: 0, hasta: 500 },
      { con: 'indirecto', desde: 500, hasta: 1000 },
    ]);
    expect(tramosDe({ tamano: 70_000_000, bytesPorBloque: 1024 }).map(({ con }) => con)).toEqual([
      'directos',
      'indirecto',
      'doble',
      'triple',
    ]);
    expect(tramosDe({ tamano: 0, bytesPorBloque: 1024 })).toEqual([]);
  });

  test('con la mano se pide el byte que hay debajo', () => {
    expect([-1, 0, 0.5, 1, 2].map((parte) => byteEn(1000, parte))).toEqual([0, 0, 500, 999, 999]);
  });
});

describe('las cantidades escritas', () => {
  test.each([
    ['49153', 49_153],
    ['49 153', 49_153],
    ['49.153', 49_153],
    ['64 MiB', 64 * 1024 ** 2],
    ['1gib', 1024 ** 3],
    ['0', 0],
  ])('«%s»', (escrito, bytes) => {
    expect(leerBytes(escrito)).toBe(bytes);
  });

  test.each(['', 'mucho', '-3', '3 kg', 'MiB', '9'.repeat(20)])('«%s» no lo es', (escrito) => {
    expect(leerBytes(escrito)).toBeNull();
  });
});

propiedad.prop([fc.nat(20 * 1024 ** 3), fc.constantFrom(1024 as const, 2048 as const, 4096 as const)])(
  'con cualquier tamaño, el byte pedido está dentro y su camino existe',
  (tamano, bytesPorBloque) => {
    const nueva = conTamano({ ...GRANDE, bytesPorBloque }, tamano);
    expect(nueva.tamano).toBeLessThanOrEqual(tamano);
    if (nueva.tamano === 0) expect(nueva.posicion).toBeNull();
    else expect(paradas(nueva).length).toBeGreaterThan(0);
    const tramos = tramosDe(nueva);
    expect(tramos[0]?.desde ?? 0).toBe(0);
    expect(tramos.at(-1)?.hasta ?? 1000).toBe(1000);
  },
);
