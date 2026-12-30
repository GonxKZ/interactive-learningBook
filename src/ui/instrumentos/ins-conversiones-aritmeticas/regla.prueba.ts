import { describe, expect, it, test } from 'vitest';
import { TIPOS, limitesDe } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import type { Tipo } from '#dominio/instrumentos/ins-conversiones-aritmeticas/mezcla.ts';
import { racional } from '#dominio/numeros/racional.ts';
import { alcanceDe, enLaRegla, MARCAS } from './regla.ts';

describe('la regla', () => {
  test.each<[bigint, number]>([
    [0n, 0.5],
    [1n, 0.5 + 1 / 128],
    [-1n, 0.5 - 1 / 128],
    [2n ** 32n - 1n, 0.75],
    [2n ** 64n - 1n, 1],
    [-(2n ** 90n), 0],
  ])('el %s cae en %d', (numero, sitio) => {
    expect(enLaRegla(racional(numero))).toBeCloseTo(sitio, 9);
  });

  it('cada número cae más a la derecha que los menores que él', () => {
    const sitios = [-9e9, -300, -1, 0, 0.5, 1, 97, 9e9].map((numero) =>
      enLaRegla(racional(BigInt(numero * 2), 2n)),
    );
    expect(sitios).toEqual(sitios.toSorted((una, otra) => una - otra));
    expect(new Set(sitios).size).toBe(sitios.length);
  });

  test.each(TIPOS.filter((tipo): tipo is Exclude<Tipo, 'float' | 'double'> => !/float|double/u.test(tipo)))(
    'lo que alcanza un `%s` acaba donde caen el menor y el mayor de los suyos',
    (tipo) => {
      for (const plataforma of ['linux', 'windows'] as const) {
        const { desde, hasta } = alcanceDe(tipo, plataforma);
        const { menor, mayor } = limitesDe(tipo, plataforma);
        expect(enLaRegla(racional(menor))).toBeCloseTo(desde, 2);
        expect(enLaRegla(racional(mayor))).toBeCloseTo(hasta, 9);
      }
    },
  );

  it('un `float` llega de punta a punta, y solo tiene todos los enteros hasta 2²⁴', () => {
    expect(alcanceDe('float', 'linux')).toEqual({ desde: 0, hasta: 1, firme: 24 / 128 });
    expect(alcanceDe('double', 'linux').firme).toBe(53 / 128);
  });

  it('las marcas están en su sitio', () => {
    expect(MARCAS.map(({ en }) => en)).toEqual([1 / 128, 33 / 128, 0.5, 0.75, 1]);
  });
});
