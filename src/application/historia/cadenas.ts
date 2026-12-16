/**
 * Para seguir una cadena de ideas desde el corte: de qué hitos viene cada uno (resolvió el problema
 * que dejaron) y a cuáles llevó (resolvieron el que dejó él). Solo los vínculos de problema a
 * solución, que son los que dibujan los hilos.
 */
import type { IdHito } from '#dominio/compartido/identificadores.ts';
import { antecedentesDe, consecuentesDe, indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';

export interface Cadena {
  readonly antes: readonly IdHito[];
  readonly despues: readonly IdHito[];
}

const DE_PROBLEMA_A_SOLUCION = { tipos: ['problem_to_solution'] } as const;

export function cadenasDelCorte(hipergrafo: Hipergrafo): ReadonlyMap<IdHito, Cadena> {
  const historia = indexarHistoria(hipergrafo);
  return new Map(
    historia.hitos.map(({ id }) => [
      id,
      {
        antes: antecedentesDe(historia, id, DE_PROBLEMA_A_SOLUCION).map(({ desde }) => desde.id),
        despues: consecuentesDe(historia, id, DE_PROBLEMA_A_SOLUCION).map(({ hacia }) => hacia.id),
      },
    ]),
  );
}
