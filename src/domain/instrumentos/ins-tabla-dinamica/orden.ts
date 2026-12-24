/** En qué orden se rellena una tabla. Un turno son las casillas que se calculan a la vez. */
import type { Tabla } from './problemas.ts';

export type Orden = 'filas' | 'a-la-vez' | 'libreta';

/** De una en una, de arriba abajo y de izquierda a derecha. */
const porFilas = ({ casillas }: Tabla): readonly (readonly number[])[] =>
  casillas.flatMap(({ dada }, lugar) => (dada ? [] : [[lugar]]));

/** Cada una en el primer turno en el que ya están las que necesita. Entre palabras, salen las diagonales. */
function aLaVez({ casillas }: Tabla): readonly (readonly number[])[] {
  const turnoDe: number[] = [];
  const turnos: number[][] = [];
  for (const [lugar, { dada, llegadas }] of casillas.entries()) {
    const turno = dada ? 0 : 1 + Math.max(0, ...llegadas.map(({ desde }) => turnoDe[desde] ?? 0));
    turnoDe.push(turno);
    if (turno > 0) (turnos[turno - 1] ??= []).push(lugar);
  }
  return turnos;
}

/** Como la función que se llama a sí misma y apunta. Solo pasa por las que alguien necesita. */
function conLibreta({ casillas, finales }: Tabla): readonly (readonly number[])[] {
  const apuntadas = new Set<number>();
  const turnos: number[][] = [];
  const pedir = (lugar: number): void => {
    const casilla = casillas[lugar];
    if (casilla === undefined || casilla.dada || apuntadas.has(lugar)) return;
    for (const { desde } of casilla.llegadas) pedir(desde);
    apuntadas.add(lugar);
    turnos.push([lugar]);
  };
  for (const final of finales) pedir(final);
  return turnos;
}

export function turnosDe(tabla: Tabla, orden: Orden): readonly (readonly number[])[] {
  switch (orden) {
    case 'filas':
      return porFilas(tabla);
    case 'a-la-vez':
      return aLaVez(tabla);
    case 'libreta':
      return conLibreta(tabla);
  }
}
