/**
 * Historias generadas para las pruebas de propiedades: pequeñas y retorcidas. Años repetidos, nombres
 * que no siguen el orden de los años, aristas repetidas entre los mismos hitos, hitos que se señalan a
 * sí mismos y nombres de arista barajados respecto al orden en que llegan.
 */
import { fc } from '@fast-check/vitest';
import type { IdHito } from '../../compartido/identificadores.ts';
import { TIPOS_DE_ARISTA } from '../hipergrafo.ts';
import type { Hipergrafo, TipoDeArista } from '../hipergrafo.ts';
import { arista, grafo, hito } from './historia.ts';

export interface Tamanos {
  readonly hitos: number;
  readonly aristas: number;
  readonly anios: readonly [number, number];
  readonly tipos?: readonly TipoDeArista[];
}

export function historias({
  hitos,
  aristas,
  anios: [primero, ultimo],
  tipos = TIPOS_DE_ARISTA.slice(0, 3),
}: Tamanos): fc.Arbitrary<Hipergrafo> {
  return fc.integer({ min: 1, max: hitos }).chain((cuantos) =>
    fc
      .record({
        nombres: fc.uniqueArray(fc.integer({ min: 10, max: 99 }), { minLength: cuantos, maxLength: cuantos }),
        anios: fc.array(fc.integer({ min: primero, max: ultimo }), {
          minLength: cuantos,
          maxLength: cuantos,
        }),
        aristas: fc.array(
          fc.record({
            desde: fc.nat(cuantos - 1),
            hacia: fc.nat(cuantos - 1),
            tipo: fc.constantFrom(...tipos),
          }),
          { maxLength: aristas },
        ),
      })
      .chain((partes) =>
        fc
          .uniqueArray(fc.integer({ min: 100, max: 999 }), {
            minLength: partes.aristas.length,
            maxLength: partes.aristas.length,
          })
          .map((ids): Hipergrafo => {
            const hitoN = (indice: number): IdHito => `ms-h${partes.nombres[indice] ?? 0}`;
            return grafo(
              partes.nombres.map((_, indice) => hito(hitoN(indice), partes.anios[indice] ?? primero)),
              partes.aristas.map(({ desde, hacia, tipo }, indice) =>
                arista(`e-${ids[indice] ?? 0}`, hitoN(desde), hitoN(hacia), tipo),
              ),
            );
          }),
      ),
  );
}
