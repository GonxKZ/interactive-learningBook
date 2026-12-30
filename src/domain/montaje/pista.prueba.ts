import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { enElCuadro } from './cuadro.ts';
import { pista } from './pista.ts';

const numero = fc.integer({ min: -40, max: 40 });
/** Entre dos esquinas seguidas hay siempre algún camino. */
const camino = fc.array(fc.tuple(numero, numero), { minLength: 2, maxLength: 6 }).filter((esquinas) =>
  esquinas.every(([x, z], i) => {
    const [antesX, antesZ] = esquinas[i - 1] ?? [NaN, NaN];
    return x !== antesX || z !== antesZ;
  }),
);

describe('una pista', () => {
  it('va seguida de la primera esquina a la última, y la punta cae en ella', () => {
    fc.assert(
      fc.property(camino, (esquinas) => {
        const [primera, ultima] = [esquinas[0], esquinas.at(-1)];
        const [punta, ...tramos] = pista('a', 'p', {
          camino: esquinas.flat(),
          sobre: { en: [0, 2, 0], grados: 0 },
        }).toReversed();
        const hilos = tramos.toReversed().flatMap((uno) => (uno.forma === 'hilo' ? [uno] : []));
        expect(hilos).toHaveLength(esquinas.length - 1);
        expect(hilos[0]?.en).toEqual([primera?.[0], 2.075, primera?.[1]]);
        for (const [i, { en }] of hilos.entries()) if (i > 0) expect(en).toEqual(hilos[i - 1]?.hasta);
        expect(punta).toMatchObject({ forma: 'hoja', en: [ultima?.[0], 2, ultima?.[1]] });
      }),
    );
  });

  it('la punta mide lo mismo con cualquier largo, menos si el último tramo es más corto que ella', () => {
    const largoDeLaPunta = (camino: readonly number[]): number => {
      const punta = pista('a', null, { camino, radio: 0.1 }).at(-1);
      return punta?.forma === 'hoja' ? Math.max(...punta.hoja.contorno.map(([x]) => -x)) : NaN;
    };
    expect(largoDeLaPunta([0, 0, 5, 0])).toBeCloseTo(0.8, 8);
    expect(largoDeLaPunta([0, 0, 50, 0])).toBeCloseTo(0.8, 8);
    expect(largoDeLaPunta([0, 0, 0.5, 0])).toBeCloseTo(0.5, 8);
  });

  it('en un plano inclinado no se separa de él', () => {
    const sobre = { en: [1, 3, -2], grados: 30 } as const;
    const [tramo, punta] = pista('a', 'p', { camino: [0, 0, 6, 4], sobre, radio: 0.1 });
    if (tramo?.forma !== 'hilo' || punta === undefined) throw new Error('falta algo');
    expect(tramo.en).toEqual(enElCuadro(sobre, 0, 0, 0.1));
    expect(punta).toMatchObject({ en: enElCuadro(sobre, 6, 4), giro: [30, 0, 0] });
  });

  it('sin pieza no la lleva, y con un solo punto no hay pista', () => {
    for (const uno of pista('a', null, { camino: [0, 0, 1, 0] })) expect(uno).not.toHaveProperty('pieza');
    expect(pista('a', 'p', { camino: [3, 4] })).toEqual([]);
  });
});
