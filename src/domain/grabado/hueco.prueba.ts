import { describe, expect, it } from 'vitest';
import type { Impreso, Solido, V3 } from '../montaje/montaje.ts';
import { cuerposDe } from './cuerpos.ts';
import { HUECO, huecoDe } from './hueco.ts';

/** El hueco de una letra de cuerpo 2 en una tarjeta de esas medidas. */
function hueco(
  mide: V3,
  { linea = 0, giro, ...impreso }: Partial<Impreso> & { linea?: number; giro?: V3 } = {},
): number {
  const tarjeta: Solido = {
    id: 'tarjeta',
    forma: 'caja',
    en: [3, 1, -2],
    mide,
    material: 'papel',
    impresos: [{ texto: '0', en: [0, 0], cuerpo: 2, ...impreso }],
    ...(giro === undefined ? {} : { giro }),
  };
  const [cuerpo] = cuerposDe(tarjeta);
  const [letra] = cuerpo?.letras ?? [];
  if (cuerpo === undefined || letra === undefined) throw new Error('La tarjeta tenía que llevar su letra');
  return huecoDe(letra, cuerpo.caras, linea);
}

describe('el hueco de una letra', () => {
  it('es entero si no hay ningún borde cerca', () => {
    expect(hueco([20, 1, 20])).toBe(HUECO);
    expect(hueco([20, 1, 20], { linea: 0.5 })).toBe(HUECO);
  });

  it('en una tarjeta justa llega hasta el borde y no lo pisa', () => {
    // La cifra ocupa 0,516 cuerpos: quedan 0,142 a cada lado.
    expect(hueco([1.6, 1, 20])).toBeCloseTo(2 * (0.4 - 0.258), 9);
    expect(hueco([1.6, 1, 20], { linea: 0.05 })).toBeCloseTo(2 * (0.4 - 0.258 - 0.05), 9);
  });

  it('por arriba y por abajo también', () => {
    expect(hueco([20, 1, 1.6])).toBeCloseTo(2 * (0.4 - 0.34), 9);
    // Más cerca del borde de abajo, manda ese; y lo que cuelga del renglón baja más.
    expect(hueco([20, 1, 4], { en: [0, 1.2] })).toBeCloseTo(2 * (0.4 - 0.3), 9);
    expect(hueco([20, 1, 2], { texto: 'p' })).toBeCloseTo(2 * (0.5 - 0.46), 9);
  });

  it('cuanto más larga la palabra, menos hueco; y si no cabe, ninguno', () => {
    expect(hueco([3.8, 1, 20], { texto: 'uno' })).toBeCloseTo(2 * (0.95 - 0.774), 9);
    expect(hueco([3, 1, 20], { texto: 'cuatro' })).toBe(0);
    expect(hueco([1, 1, 20], { linea: 1 })).toBe(0);
  });

  it('en una esquina se mide en diagonal hasta ella', () => {
    // La cara llega 0,3 cuerpos más allá de la letra por la derecha y 0,1 por abajo.
    expect(hueco([20, 1, 20], { en: [10 - 2 * 0.558, 10 - 2 * 0.4] })).toBeCloseTo(0.2, 9);
  });

  it('no depende de cómo esté girada la pieza', () => {
    for (const giro of [
      [0, 30, 0],
      [90, 0, 0],
      [20, -50, 10],
    ] as const)
      expect(hueco([1.6, 1, 20], { giro })).toBeCloseTo(hueco([1.6, 1, 20]), 9);
  });

  it('en una tapa redonda cuenta el círculo, y no el cuadrado que lo encierra', () => {
    const ficha: Solido = {
      id: 'ficha',
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [2, 1, 2],
      material: 'papel',
      impresos: [{ texto: '0', en: [0, 0], cuerpo: 2 }],
    };
    const [cuerpo] = cuerposDe(ficha);
    const [letra] = cuerpo?.letras ?? [];
    if (cuerpo === undefined || letra === undefined) throw new Error('La ficha tenía que llevar su letra');
    const hastaElBorde = 0.5 - Math.hypot(0.258, 0.34);
    expect(huecoDe(letra, cuerpo.caras, 0)).toBeGreaterThan(2 * hastaElBorde * 0.9);
    expect(huecoDe(letra, cuerpo.caras, 0)).toBeLessThanOrEqual(2 * hastaElBorde + 1e-9);
  });
});
