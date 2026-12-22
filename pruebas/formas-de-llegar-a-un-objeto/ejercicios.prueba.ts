/** Las soluciones que se hacen con lápiz o con el instrumento, comprobadas con el propio instrumento. */
import { describe, expect, it } from 'vitest';
import {
  anadir,
  empezar,
  llevaA,
  pedirOtra,
  quitar,
} from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type { Cambio, Mundo } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { salidaDe } from './_salidas.ts';

const encuentran = (mundo: Mundo): readonly string[] =>
  (['puntero', 'indice', 'handle'] as const).map((manera) => {
    const { clase, letra } = llevaA(mundo, manera);
    return letra ?? clase;
  });

describe('sigue a la partícula c', () => {
  it('la tabla de la solución es la que sale', () => {
    const pasos: readonly ((mundo: Mundo) => Cambio)[] = [
      (mundo) => quitar(mundo, 1),
      anadir,
      anadir,
      anadir,
    ];
    let mundo = empezar('abc', 4);
    const tabla = pasos.map((paso) => {
      ({ mundo } = paso(mundo));
      return encuentran(mundo);
    });
    expect(tabla).toEqual([
      ['vacia', 'vacia', 'c'],
      ['d', 'd', 'c'],
      ['d', 'd', 'c'],
      ['liberado', 'd', 'c'],
    ]);
  });
});

describe('una dirección que vuelve a valer', () => {
  it('sale en dos pasos y no en uno', () => {
    const llena = empezar('abcd', 4);
    const crecida = anadir(llena).mundo;
    const fin = pedirOtra(crecida).mundo;
    const clases = (mundo: Mundo): readonly string[] =>
      (['direccion', 'puntero', 'indice'] as const).map((manera) => llevaA(mundo, manera).clase);
    expect(clases(crecida)).toEqual(['liberado', 'liberado', 'bien']);
    expect(clases(pedirOtra(llena).mundo)).toEqual(['bien', 'bien', 'bien']);
    expect(clases(fin)).toEqual(['ajena', 'sin-permiso', 'bien']);
  });
});

describe('cuántas direcciones siguen valiendo', () => {
  it('todas las que llegaron después de la última mudanza', () => {
    let cabida = 4;
    let ultimaMudanza = 0;
    for (let cuantas = 0; cuantas < 1000; cuantas += 1) {
      if (cuantas < cabida) continue;
      cabida *= 2;
      ultimaMudanza = cuantas;
    }
    expect(ultimaMudanza).toBe(512);
    expect(salidaDe('mil', 'ejecutar')).toContain(
      `siguen valiendo ${String(1000 - ultimaMudanza)} direcciones`,
    );
  });
});

describe('reparte 32 bits', () => {
  it('con 14 bits caben los lugares, y quedan 18 para la generación', () => {
    expect(2 ** 13).toBeLessThan(10_000);
    expect(2 ** 14).toBeGreaterThan(10_000);
    expect(Math.round(2 ** 18 / 60)).toBe(4369);
    expect(Math.round(2 ** 14 / 60)).toBe(273);
    expect(((2 ** 14 / 60) * 2 ** 18) / (365 * 24 * 3600)).toBeGreaterThan(2);
    expect(Math.floor(2 ** 16 / 60 / 60)).toBe(18);
  });
});
