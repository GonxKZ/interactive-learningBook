import { describe, expect, it } from 'vitest';
import { altoDeLaPlaca, camino, FICHERO, mandosDe, REGISTROS, SILUETA_DE_LA_ALU, tarjeta } from './placa.ts';
import type { Hueco, Tramo } from './placa.ts';

type Punto = readonly [x: number, y: number];

const { contador, instruccion, dato, acumulador, cero, alu } = REGISTROS;
const CONTROL = mandosDe(false);
/** De dónde sale y a dónde llega cada cable que no depende de la tarjeta. */
const EXTREMOS: readonly (readonly [Tramo, Hueco, Hueco])[] = [
  ['direccion-contador', instruccion, contador],
  ['acumulador-alu', acumulador, alu],
  ['dato-alu', dato, alu],
  ['alu-acumulador', alu, acumulador],
  ['acumulador-cero', acumulador, cero],
  ['cero-control', cero, CONTROL],
  ['codigo-control', instruccion, CONTROL],
];

const enElBorde = ([px, py]: Punto, { x, y, ancho, alto }: Hueco): boolean =>
  px >= x &&
  px <= x + ancho &&
  py >= y &&
  py <= y + alto &&
  (px === x || px === x + ancho || py === y || py === y + alto);

const extremos = (tramo: Tramo, celda: number | null): readonly [Punto, Punto] => {
  const puntos = camino(tramo, celda);
  const [primero, ultimo] = [puntos[0], puntos.at(-1)];
  if (primero === undefined || ultimo === undefined) throw new Error(`${tramo} no tiene puntos`);
  return [primero, ultimo];
};

describe('los cables', () => {
  it.for(EXTREMOS)('%s va del borde de una pieza al de la otra', ([tramo, desde, hacia]) => {
    const [sale, llega] = extremos(tramo, null);
    expect(enElBorde(sale, desde)).toBe(true);
    expect(enElBorde(llega, hacia)).toBe(true);
  });

  it('los de la memoria acaban debajo de su tarjeta, o en el borde del fichero si no hay ninguna', () => {
    for (const tramo of [
      'contador-memoria',
      'direccion-memoria',
      'mano-memoria',
      'acumulador-memoria',
    ] as const) {
      expect(enElBorde(extremos(tramo, 6)[1], tarjeta(6))).toBe(true);
      expect(enElBorde(extremos(tramo, null)[1], FICHERO)).toBe(true);
    }
    for (const [tramo, registro] of [
      ['memoria-instruccion', instruccion],
      ['memoria-dato', dato],
    ] as const) {
      const [sale, llega] = extremos(tramo, 9);
      expect(enElBorde(sale, tarjeta(9))).toBe(true);
      expect(enElBorde(llega, registro)).toBe(true);
    }
    expect(enElBorde(extremos('contador-memoria', 0)[0], contador)).toBe(true);
    expect(enElBorde(extremos('direccion-memoria', 0)[0], instruccion)).toBe(true);
    expect(enElBorde(extremos('mano-memoria', 0)[0], CONTROL)).toBe(true);
    expect(enElBorde(extremos('acumulador-memoria', 0)[0], acumulador)).toBe(true);
  });

  it('a la ALU llegan por sus dos hombros y salen por abajo', () => {
    const numeros = SILUETA_DE_LA_ALU.match(/\d+/gu)?.map(Number) ?? [];
    expect(Math.max(...numeros)).toBe(alu.ancho);
    const [porLaIzquierda, porLaDerecha] = [
      extremos('acumulador-alu', null)[1],
      extremos('dato-alu', null)[1],
    ];
    expect(porLaIzquierda[0] - alu.x).toBeLessThan(37);
    expect(porLaDerecha[0] - alu.x).toBeGreaterThan(55);
  });
});

describe('el sitio', () => {
  it('nada se pisa', () => {
    const todos: readonly Hueco[] = [FICHERO, ...Object.values(REGISTROS), CONTROL];
    for (const uno of todos)
      for (const otro of todos)
        if (uno !== otro) {
          const separados =
            uno.x + uno.ancho <= otro.x ||
            otro.x + otro.ancho <= uno.x ||
            uno.y + uno.alto <= otro.y ||
            otro.y + otro.alto <= uno.y;
          expect(separados).toBe(true);
        }
  });

  it('con los mandos del lector el panel es más alto, y la placa crece lo mismo', () => {
    expect(mandosDe(true).y).toBe(CONTROL.y);
    expect(altoDeLaPlaca(true) - altoDeLaPlaca(false)).toBe(mandosDe(true).alto - CONTROL.alto);
    expect(altoDeLaPlaca(false)).toBeGreaterThan(CONTROL.y + CONTROL.alto);
  });
});
