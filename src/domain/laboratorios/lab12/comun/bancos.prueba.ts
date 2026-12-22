import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BANCOS, bancoDe, pasadasNecesarias, repartir } from './bancos.ts';

const conPaso = (paso: number, inicio = 0): number[] =>
  Array.from({ length: 32 }, (_, carril) => inicio + carril * paso);

describe('bancos de la memoria compartida', () => {
  it('reparte las palabras seguidas entre bancos seguidos', () => {
    expect([0, 1, 31, 32, 33, 64].map(bancoDe)).toEqual([0, 1, 31, 0, 1, 0]);
    expect(BANCOS).toBe(32);
  });

  it('con paso 1 sirve a los 32 carriles en una sola pasada', () => {
    const pasadas = repartir(conPaso(1));
    expect(pasadas).toHaveLength(1);
    expect(pasadas[0]?.map(({ banco, palabra, carriles }) => [banco, palabra, carriles])).toEqual(
      Array.from({ length: 32 }, (_, k) => [k, k, [k]]),
    );
  });

  it('con paso 2 necesita dos pasadas, y la segunda es la de los carriles altos', () => {
    const pasadas = repartir(conPaso(2));
    expect(pasadas.map((pasada) => pasada.flatMap(({ carriles }) => carriles))).toEqual([
      Array.from({ length: 16 }, (_, k) => k),
      Array.from({ length: 16 }, (_, k) => k + 16),
    ]);
    expect(pasadas[1]?.[0]).toEqual({ banco: 0, palabra: 32, carriles: [16] });
  });

  it('una palabra pedida por todos se lee una vez y llega a todos', () => {
    const pasadas = repartir(conPaso(0, 5));
    expect(pasadas).toEqual([[{ banco: 5, palabra: 5, carriles: Array.from({ length: 32 }, (_, k) => k) }]]);
  });

  it('con paso 32 todos caen en el banco 0 y hacen cola de uno en uno', () => {
    const pasadas = repartir(conPaso(32));
    expect(pasadas).toHaveLength(32);
    expect(pasadas.map((pasada) => pasada.map(({ palabra }) => palabra))).toEqual(
      Array.from({ length: 32 }, (_, k) => [k * 32]),
    );
  });

  it('los carriles que no piden nada no ocupan ningún banco', () => {
    expect(repartir([null, 3, null, 35])).toEqual([
      [{ banco: 3, palabra: 3, carriles: [1] }],
      [{ banco: 3, palabra: 35, carriles: [3] }],
    ]);
    expect(repartir(Array.from({ length: 32 }, () => null))).toEqual([]);
    expect(pasadasNecesarias([null, null])).toBe(0);
  });

  it('dentro de un banco, primero va la palabra del carril más bajo', () => {
    expect(repartir([64, 32, 0, 32]).map((pasada) => pasada.map(({ palabra }) => palabra))).toEqual([
      [64],
      [32],
      [0],
    ]);
  });

  it('el paso p necesita tantas pasadas como el máximo común divisor de p y 32', () => {
    const mcd = (a: number, b: number): number => (b === 0 ? a : mcd(b, a % b));
    for (let paso = 1; paso <= 64; paso += 1) {
      expect(pasadasNecesarias(conPaso(paso, paso % 7))).toBe(mcd(paso, 32));
    }
  });

  it('cada carril recibe su palabra una vez, y ningún banco entrega dos en la misma pasada', () => {
    const peticion = fc.array(fc.option(fc.integer({ min: 0, max: 2047 }), { nil: null }), {
      minLength: 32,
      maxLength: 32,
    });
    fc.assert(
      fc.property(peticion, (palabras) => {
        const pasadas = repartir(palabras);
        const distintas = new Map<number, Set<number>>();
        for (const palabra of palabras) {
          if (palabra === null) continue;
          const banco = bancoDe(palabra);
          distintas.set(banco, (distintas.get(banco) ?? new Set()).add(palabra));
        }
        const esperadas = Math.max(
          0,
          ...[...distintas.values()].map((palabrasDelBanco) => palabrasDelBanco.size),
        );
        expect(pasadas).toHaveLength(esperadas);
        expect(pasadasNecesarias(palabras)).toBe(esperadas);
        const servidos = pasadas.flatMap((pasada) => pasada.flatMap(({ carriles }) => carriles));
        expect([...servidos].sort((a, b) => a - b)).toEqual(
          palabras.flatMap((palabra, carril) => (palabra === null ? [] : [carril])),
        );
        for (const pasada of pasadas) {
          const bancos = pasada.map(({ banco }) => banco);
          expect(new Set(bancos).size).toBe(bancos.length);
          expect(bancos).toEqual([...bancos].sort((a, b) => a - b));
          for (const { banco, palabra, carriles } of pasada) {
            expect(bancoDe(palabra)).toBe(banco);
            expect(carriles.every((carril) => palabras[carril] === palabra)).toBe(true);
          }
        }
      }),
    );
  });
});
