/**
 * Un letrero que se agranda no se sale de su cara, no pisa a otro y no se mete debajo de nada que no lo tapara ya. Se mira
 * desde arriba y por el camino por el que lo hace la página, que no es el que ha seguido `crecer.ts` para calcularlo.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TOPE } from '../grabado/letra.ts';
import type { Impreso, Montaje, Solido } from '../montaje/montaje.ts';
import { topesDe } from './crecer.ts';
import { letrerosDe, topeDe } from './legible.ts';
import type { Letrero } from './legible.ts';
import { letrasALaVista } from './letras-a-la-vista.ts';
import type { Proyector, Rectangulo } from './llamadas.ts';

const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });

/** Desde tan arriba que no hay perspectiva: una unidad de la mesa es una de la imagen. */
const proyector: Proyector = ([x, y, z]) => ({ x, y: z, fondo: 1e6 - y });
const desdeArriba = { ojo: [0, 1e6, 0], proyector } as const;

const PALABRAS = ['uno', 'dos', '147', 'página', 'cuatro', '0x7ffe', 'Ñu', ''] as const;
const impreso: fc.Arbitrary<Impreso> = fc.record({
  texto: fc.constantFrom(...PALABRAS),
  en: fc.tuple(entre(-4, 4), entre(-4, 4)),
  cuerpo: fc.constantFrom(0.8, 1, 1.6),
  letra: fc.constantFrom('interfaz' as const, 'codigo' as const),
});
/** Una tarjeta en la mesa, con unos cuantos textos, y encima o al lado, otras más pequeñas. */
const lamina: fc.Arbitrary<Montaje> = fc
  .record({
    ancho: entre(3, 12),
    alto: entre(2, 12),
    impresos: fc.array(impreso, { minLength: 1, maxLength: 5 }),
    encima: fc.array(
      fc.record({ x: entre(-8, 8), y: fc.constantFrom(-2, 0, 1, 1.2), z: entre(-8, 8), mide: entre(0.5, 4) }),
      { maxLength: 4 },
    ),
  })
  .map(({ ancho, alto, impresos, encima }) => ({
    metros: 1,
    pose: { mira: [0, 0, 0], distancia: 60, grados: 0, altura: 90 },
    solidos: [
      {
        id: 'tarjeta',
        pieza: 'tarjeta',
        forma: 'caja',
        en: [0, 0, 0],
        mide: [ancho, 1, alto],
        material: 'papel',
        impresos,
      },
      ...encima.map(({ x, y, z, mide }, i): Solido => ({
        id: `encima-${String(i)}`,
        pieza: 'encima',
        forma: 'caja',
        en: [x, y, z],
        mide: [mide, 1, mide],
        material: 'papel',
      })),
    ],
  }));

const seTocan = (a: Rectangulo, b: Rectangulo): boolean =>
  a[0] < b[2] - 1e-6 && b[0] < a[2] - 1e-6 && a[1] < b[3] - 1e-6 && b[1] < a[3] - 1e-6;
const cabeEn = (a: Rectangulo, b: Rectangulo): boolean =>
  a[0] >= b[0] - 1e-6 && a[1] >= b[1] - 1e-6 && a[2] <= b[2] + 1e-6 && a[3] <= b[3] + 1e-6;

/** Lo que ocupa cada texto a su tamaño y tan grande como puede llegar a verse, y lo que hay encima de la tarjeta. */
function deLasDosManeras({ solidos }: Montaje, tope: (uno: Letrero) => number) {
  const [tarjeta, ...otras] = solidos;
  if (tarjeta === undefined || !('mide' in tarjeta)) throw new Error('Falta la tarjeta');
  const { impresos = [] } = tarjeta;
  // Cada texto en su propia tarjeta: así ninguno tapa a otro al mirar lo que ocupa.
  const cajas = impresos.flatMap((uno, cual) => {
    if (uno.texto.trim() === '') return [];
    const sola = [{ ...tarjeta, impresos: [uno] }];
    const [letrero] = letrerosDe(sola);
    if (letrero === undefined) return [];
    const [suya] = letrasALaVista(sola, 0, desdeArriba);
    const [grande] = letrasALaVista(sola, 0, desdeArriba, () => tope({ ...letrero, cual }));
    return suya === undefined || grande === undefined ? [] : [{ suya: suya.caja, grande: grande.caja }];
  });
  const [w, , h] = tarjeta.mide;
  const cara: Rectangulo = [-w / 2, -h / 2, w / 2, h / 2];
  const encima = otras.flatMap((una): Rectangulo[] => {
    if (!('mide' in una) || una.en[1] < 0.5) return [];
    const [[x, , z], [mide]] = [una.en, una.mide];
    return [[x - mide / 2, z - mide / 2, x + mide / 2, z + mide / 2]];
  });
  return { cajas, cara, encima };
}

describe('un letrero agrandado hasta donde puede', () => {
  it('no se sale de su cara, ni pisa a otro, ni se mete debajo de nada, si a su tamaño no lo hacía', () => {
    fc.assert(
      fc.property(lamina, (montaje) => {
        const topes = topesDe([montaje]);
        const { cajas, cara, encima } = deLasDosManeras(montaje, ({ solido, cual }) =>
          topeDe(topes, solido, cual),
        );
        for (const [i, { suya, grande }] of cajas.entries()) {
          if (cabeEn(suya, cara)) expect(cabeEn(grande, cara)).toBe(true);
          for (const pieza of encima) if (!seTocan(suya, pieza)) expect(seTocan(grande, pieza)).toBe(false);
          for (const otra of cajas.slice(i + 1))
            if (!seTocan(suya, otra.suya)) expect(seTocan(grande, otra.grande)).toBe(false);
        }
      }),
      { numRuns: 400 },
    );
  });

  it('crece entre nada y el tope, y los del mismo tamaño de una pieza, todos lo mismo', () => {
    fc.assert(
      fc.property(lamina, (montaje) => {
        const topes = topesDe([montaje]);
        const [{ impresos = [] } = {}] = montaje.solidos;
        const suyos = impresos.map(({ cuerpo }, i) => ({ cuerpo, crece: topeDe(topes, 'tarjeta', i) }));
        for (const { crece } of suyos) {
          expect(crece).toBeGreaterThanOrEqual(1);
          expect(crece).toBeLessThanOrEqual(TOPE);
        }
        for (const iguales of Map.groupBy(suyos, ({ cuerpo }) => cuerpo).values())
          expect(new Set(iguales.map(({ crece }) => crece)).size).toBe(1);
      }),
    );
  });
});
