/** Lo ocurrido, contado por ratos seguidos de procesador en vez de paso a paso. */
import type { Espera, Estado, Tramo } from './planificador.ts';

/** Un rato con el procesador y, si con él empieza un trabajo, lo que ese trabajo había esperado. */
export interface Rato extends Tramo {
  readonly espero: number | null;
}

export function ratosDe({ diario }: Pick<Estado, 'diario'>, tarea: number): readonly Rato[] {
  const suyos = diario.filter((tramo) => tramo.tarea === tarea);
  return suyos.map((tramo, lugar) => {
    const previo = suyos[lugar - 1];
    const empieza = previo === undefined || previo.fin === 'acaba';
    return { ...tramo, espero: empieza ? tramo.desde - tramo.tocaba : null };
  });
}

export const esperasDe = ({ esperas }: Pick<Estado, 'esperas'>, tarea: number): readonly Espera[] =>
  esperas.filter((espera) => espera.tarea === tarea);

/** Los momentos en los que le ha tocado trabajar, los de lo que ya ha hecho y los de lo que debe. */
export function avisosDe({ diario, tareas }: Estado, tarea: number): readonly number[] {
  const hechos = diario.filter((tramo) => tramo.tarea === tarea).map(({ tocaba }) => tocaba);
  return [...new Set([...hechos, ...(tareas[tarea]?.vencidas ?? [])])].toSorted((una, otra) => una - otra);
}

/** Lo que tuvo que esperar un trabajo por culpa de cada rato de las demás, antes de empezar. */
export function quitesDe({ diario }: Pick<Estado, 'diario'>, { tarea, tocaba, desde, espero }: Rato) {
  if (espero === null || espero === 0) return [];
  return diario.flatMap((tramo) => {
    const ms = Math.min(tramo.hasta, desde) - Math.max(tramo.desde, tocaba);
    return tramo.tarea === tarea || ms <= 0 ? [] : [{ tramo, ms }];
  });
}

/** Cómo acaba un rato. `null` si todavía tiene el procesador. */
export type Final =
  | { readonly tipo: 'acaba' | 'apartada' }
  | { readonly tipo: 'se-lo-quitan' | 'turno'; readonly quien: number }
  | null;

export function finalDe({ diario, tareas, actual }: Estado, { tarea, reparto, fin }: Tramo): Final {
  if (fin !== null) return { tipo: fin };
  const quien = diario.find((tramo) => tramo.reparto > reparto)?.tarea ?? actual;
  if (quien === null || quien === tarea) return null;
  return {
    tipo: tareas[quien]?.prioridad === tareas[tarea]?.prioridad ? 'turno' : 'se-lo-quitan',
    quien,
  };
}
