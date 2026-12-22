import { describe, expect, it } from 'vitest';
import {
  BYTES_DE_SITIO,
  comoTexto,
  disponer,
  escribir,
  igualesSegunElTipo,
  leer,
  papelDelBit,
  representacionesIguales,
  TIPOS,
} from './representacion.ts';
import type { IdTipo } from './representacion.ts';

const bytes = (texto: string): readonly number[] =>
  texto.split(' ').map((cifras) => Number.parseInt(cifras, 16));
const enHexadecimal = (lista: readonly number[]): string =>
  lista.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');
/** Los bytes que cuentan, los del tipo, de lo que se guarda en un sitio de ocho. */
const guardado = (tipo: IdTipo, ...valores: readonly number[]): string =>
  enHexadecimal(escribir(tipo, valores).slice(0, TIPOS[tipo].mide));

describe('dónde cae cada miembro', () => {
  it('una struct de char, double y char mide 24', () => {
    const { mide, miembros } = disponer([
      { nombre: 'a', escalar: 'char' },
      { nombre: 'b', escalar: 'double' },
      { nombre: 'c', escalar: 'char' },
    ]);
    expect(miembros.map(({ empieza }) => empieza)).toEqual([0, 8, 16]);
    expect(mide).toBe(24);
  });

  it('la partícula con color mide 8 y su x empieza en el 4', () => {
    expect(TIPOS.particula.mide).toBe(8);
    expect(TIPOS.particula.miembros.map(({ nombre, empieza }) => [nombre, empieza])).toEqual([
      ['color', 0],
      ['x', 4],
    ]);
  });
});

describe('los bytes de un valor, como los escriben los programas del capítulo', () => {
  it.each([
    ['double', [0], '00 00 00 00 00 00 00 00'],
    ['double', [-0], '00 00 00 00 00 00 00 80'],
    ['double', [1], '00 00 00 00 00 00 f0 3f'],
    ['float', [1], '00 00 80 3f'],
    ['int', [1], '01 00 00 00'],
    ['int', [-2], 'fe ff ff ff'],
    ['bool', [1], '01'],
    ['unsigned-char', [200], 'c8'],
    ['particula', [0x72, 7], '72 00 00 00 07 00 00 00'],
  ] as const)('%s %j', (tipo, valores, esperado) => {
    expect(guardado(tipo, ...valores)).toBe(esperado);
  });

  it('siempre da un sitio entero, con ceros detrás', () => {
    expect(escribir('bool', [1])).toHaveLength(BYTES_DE_SITIO);
  });

  it('lo que falta por dar vale 0', () => {
    expect(guardado('particula', 0x72)).toBe('72 00 00 00 00 00 00 00');
  });
});

describe('los mismos bytes con otro tipo', () => {
  const caja = [...bytes('63 61 6a 61'), 0, 0, 0, 0];
  it.each([
    ['int', '1\u202f634\u202f361\u202f699'],
    ['float', '2,7022222 × 10²⁰'],
    ['unsigned-char', '99'],
    ['bool', 'ningún valor'],
  ] as const)('como %s', (tipo, esperado) => {
    expect(comoTexto(tipo, caja)).toBe(esperado);
  });

  it('una partícula se lee miembro a miembro', () => {
    expect(comoTexto('particula', bytes('72 aa aa aa 07 00 00 00'))).toBe('color r, x 7');
    expect(comoTexto('particula', bytes('01 00 00 00 ff ff ff ff'))).toBe('color 1, x −1');
    expect(comoTexto('particula', bytes('21 00 00 00 00 00 00 00'))).toBe('color 33, x 0');
    expect(comoTexto('particula', bytes('35 00 00 00 00 00 00 00'))).toBe('color 53, x 0');
    expect(comoTexto('particula', bytes('5a 00 00 00 00 00 00 00'))).toBe('color Z, x 0');
  });

  it.each([
    ['00 00 00 00 00 00 00 80', '−0'],
    ['00 00 00 00 00 00 f0 7f', 'infinito'],
    ['00 00 00 00 00 00 f0 ff', '−infinito'],
    ['00 00 00 00 00 00 f8 7f', '`NaN`'],
    ['01 00 00 00 00 00 00 00', '5 × 10⁻³²⁴'],
    ['00 00 00 00 00 00 04 40', '2,5'],
    ['00 00 00 00 00 88 c3 40', '10\u202f000'],
    ['00 00 00 00 00 40 8f 40', '1000'],
    ['00 00 80 ff 64 cd cd 41', '999\u202f999\u202f999'],
    ['00 00 00 00 65 cd cd 41', '1 × 10⁹'],
    ['00 00 00 c0 0b 5a d6 41', '1,5 × 10⁹'],
  ])('un double con %s es %s', (guardados, esperado) => {
    expect(comoTexto('double', bytes(guardados))).toBe(esperado);
  });

  it('un bool distinto de 0 y de 1 no es ningún valor', () => {
    expect(leer('bool', bytes('00 00'))).toEqual([0]);
    expect(leer('bool', bytes('01 00'))).toEqual([1]);
    expect(leer('bool', bytes('02 00'))).toEqual([null]);
  });
});

describe('para qué sirve cada bit', () => {
  it.each([
    ['double', 7, 7, 'signo'],
    ['double', 7, 6, 'exponente'],
    ['double', 6, 4, 'exponente'],
    ['double', 6, 3, 'fraccion'],
    ['double', 0, 0, 'fraccion'],
    ['float', 3, 7, 'signo'],
    ['float', 2, 7, 'exponente'],
    ['float', 2, 6, 'fraccion'],
    ['int', 3, 7, 'signo'],
    ['int', 3, 6, 'valor'],
    ['unsigned-char', 0, 7, 'valor'],
    ['bool', 0, 0, 'valor'],
    ['bool', 0, 1, 'relleno'],
    ['particula', 0, 7, 'valor'],
    ['particula', 1, 0, 'relleno'],
    ['particula', 3, 7, 'relleno'],
    ['particula', 7, 7, 'signo'],
  ] as const)('en %s, el bit %i.%i es de %s', (tipo, byte, bit, papel) => {
    expect(papelDelBit(tipo, byte, bit)).toBe(papel);
  });
});

describe('cuándo son iguales para ==', () => {
  const sitio = (texto: string): readonly number[] => bytes(texto);
  it('los dos ceros, sí', () => {
    expect(igualesSegunElTipo('double', escribir('double', [0]), escribir('double', [-0]))).toBe(true);
  });

  it('un NaN y su copia, no', () => {
    const nada = escribir('double', [Number.NaN]);
    expect(igualesSegunElTipo('double', nada, nada)).toBe(false);
  });

  it('dos partículas con distinto relleno, sí', () => {
    expect(
      igualesSegunElTipo('particula', sitio('72 00 00 00 07 00 00 00'), sitio('72 aa aa aa 07 00 00 00')),
    ).toBe(true);
  });

  it('dos partículas con distinto color, no', () => {
    expect(
      igualesSegunElTipo('particula', escribir('particula', [0x72, 7]), escribir('particula', [0x61, 7])),
    ).toBe(false);
  });

  it('con una representación que no es ningún valor, no hay respuesta', () => {
    expect(igualesSegunElTipo('bool', sitio('02'), sitio('01'))).toBeNull();
    expect(igualesSegunElTipo('bool', sitio('01'), sitio('02'))).toBeNull();
  });
});

describe('de cuántas maneras se puede guardar', () => {
  it.each([
    ['double', escribir('double', [0]), 2],
    ['double', escribir('double', [5]), 1],
    ['double', escribir('double', [Number.NaN]), 0],
    ['int', escribir('int', [0]), 1],
    ['particula', escribir('particula', [0x72, 7]), 16_777_216],
    ['bool', escribir('bool', [2]), 0],
  ] as const)('%s', (tipo, guardados, cuantas) => {
    expect(representacionesIguales(tipo, guardados)).toBe(cuantas);
  });
});
