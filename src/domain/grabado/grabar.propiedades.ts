/** Lo que enseña una estampa es lo que se vería: se compara, punto a punto, con lo que encuentra un rayo. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Pose, Solido, V3 } from '../montaje/montaje.ts';
import { equivocados, porRayos, vistaDe } from './_pruebas/mirar.ts';
import { camaraDeEstampa } from './geometria.ts';
import { grabar } from './grabar.ts';

type Macizo = Extract<Solido, { mide: V3 }>;

const [ANCHO, ALTO] = [360, 270];
const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
const pose: fc.Arbitrary<Pose> = fc.record({
  mira: fc.constant<V3>([0, 2, 0]),
  distancia: entre(45, 90),
  grados: entre(-180, 180),
  altura: entre(8, 80),
});
const macizo = (id: string): fc.Arbitrary<Macizo> =>
  fc
    .record({
      forma: fc.constantFrom('caja', 'caja', 'cilindro', 'esfera'),
      en: fc.tuple(entre(-6, 6), entre(-3, 6), entre(-6, 6)),
      mide: fc.tuple(entre(1.5, 11), entre(1.5, 11), entre(1.5, 11)),
      giro: fc.oneof(
        fc.constant<V3>([0, 0, 0]),
        fc.tuple(entre(-180, 180), entre(-180, 180), entre(-180, 180)),
      ),
    })
    .map((resto) => ({ ...resto, id, pieza: id, material: 'estaño' }));

const mal = (solidos: readonly Macizo[], desde: Pose) => {
  const { svg } = grabar(
    { metros: 1, solidos, pose: desde },
    { ancho: ANCHO, alto: ALTO, titulo: 'Una prueba' },
  );
  const c = camaraDeEstampa(desde, ANCHO, ALTO);
  return equivocados(c, porRayos(c, solidos), vistaDe(svg), 15);
};

describe('lo que se ve en una estampa', () => {
  it('es lo que hay, estén dos cuerpos separados, apoyados o atravesados', () => {
    fc.assert(
      fc.property(macizo('a'), macizo('b'), pose, (a, b, desde) => {
        expect(mal([a, b], desde).mal).toEqual([]);
      }),
      { numRuns: 60 },
    );
  }, 90_000);

  it('también cuando un puñado de cajas se apoya en otra', () => {
    const ficha = (id: string, x: number): fc.Arbitrary<Macizo> =>
      fc
        .record({ mide: fc.tuple(entre(1, 3), entre(1, 7), entre(1, 7)), z: entre(-3, 3) })
        .map(({ mide, z }): Macizo => ({
          id,
          pieza: id,
          forma: 'caja',
          en: [x, 1, z],
          mide,
          material: 'estaño',
        }));
    const placa: Macizo = {
      id: 'placa',
      pieza: 'placa',
      forma: 'caja',
      en: [0, 0, 0],
      mide: [20, 1, 14],
      material: 'laca',
    };
    fc.assert(
      fc.property(ficha('a', -7), ficha('b', -3), ficha('c', 1), ficha('d', 5), pose, (a, b, c, d, desde) => {
        expect(mal([d, placa, a, c, b], desde).mal).toEqual([]);
      }),
      { numRuns: 30 },
    );
  }, 90_000);
});
