import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Pose } from '../montaje/montaje.ts';
import { entrePoses, vistaEn } from './recorrido.ts';
import type { Parada } from './recorrido.ts';

const lejos: Pose = { mira: [0, 0, 0], distancia: 200, grados: -20, altura: 40 };
const cerca: Pose = { mira: [30, 5, -4], distancia: 12, grados: 10, altura: 30 };
const dentro: Pose = { mira: [1, 0, 2], distancia: 21, grados: -28, altura: 38 };
const paradas: readonly Parada[] = [
  { pieza: 'modulo', nivel: 0 },
  { pieza: 'chip', nivel: 0, despiece: 0.4, pose: cerca },
  { pieza: 'banco', nivel: 0, despiece: 1, pose: cerca },
  { pieza: 'tesela', nivel: 1 },
];
const poses = [lejos, dentro];

describe('vistaEn', () => {
  it('empieza en la página y al llegar a cada parada está justo donde dice', () => {
    expect(vistaEn(0, paradas, poses)).toMatchObject({ levanta: 0, materia: 0, hondura: 0, despieces: [0, 0], presente: 0 });
    expect(vistaEn(1, paradas, poses).poses[0]).toEqual(lejos);
    const enElChip = vistaEn(2, paradas, poses);
    expect(enElChip.poses[0]).toEqual(cerca);
    expect(enElChip.despieces).toEqual([0.4, 0]);
    expect(enElChip.presente).toBe(1);
    expect(vistaEn(4, paradas, poses)).toMatchObject({ hondura: 1, presente: 3 });
  });

  it('al bajar de nivel, la cámara de fuera se queda quieta y todo el viaje lo hace la hondura', () => {
    const bajando = vistaEn(3.5, paradas, poses);
    expect(bajando.hondura).toBeCloseTo(0.5, 9);
    expect(bajando.poses).toEqual([cerca, dentro]);
    expect(bajando.despieces[0]).toBe(1);
  });

  it('es continua: un paso pequeño del mando nunca da un salto en la imagen', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 3.999, noNaN: true }), (avance) => {
        const [a, b] = [vistaEn(avance, paradas, poses), vistaEn(avance + 0.001, paradas, poses)];
        expect(Math.abs(a.hondura - b.hondura)).toBeLessThan(0.01);
        a.poses.forEach((pose, k) => {
          const otra = b.poses[k] ?? pose;
          expect(Math.abs(Math.log(pose.distancia / otra.distancia))).toBeLessThan(0.02);
        });
      }),
    );
  });
});

describe('entrePoses', () => {
  it('al acercarse, lo que está quieto en la pantalla no se mueve de su recta', () => {
    const mitad = entrePoses(lejos, cerca, 0.5);
    expect(mitad.distancia).toBeCloseTo(Math.sqrt(200 * 12), 6);
    const cuanto = mitad.mira[0] / 30;
    expect(mitad.mira[1] / 5).toBeCloseTo(cuanto, 9);
    expect(mitad.mira[2] / -4).toBeCloseTo(cuanto, 9);
    // Ya casi ha llegado al sitio, porque lo que queda es acercarse.
    expect(cuanto).toBeGreaterThan(0.75);
  });

  it('entre dos poses a la misma distancia se desplaza sin dividir por cero', () => {
    const { mira } = entrePoses(lejos, { ...lejos, mira: [10, 0, 0] }, 0.5);
    expect(mira[0]).toBeCloseTo(5, 6);
  });
});
