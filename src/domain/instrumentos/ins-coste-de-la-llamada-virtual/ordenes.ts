/** Las maneras de poner los mismos objetos en la lista. */
import { barajar, crearAzar } from '../../azar/azar.ts';
import { TODAS } from './apostar.ts';
import type { Clase } from './apostar.ts';

export type Orden = 'al-azar' | 'juntas' | 'por-turno';

/** Uno de cada clase por turno, mientras queden. */
function porTurno(fila: readonly Clase[]): readonly Clase[] {
  const montones = TODAS.map((clase) => fila.filter((una) => una === clase));
  const rondas = Math.max(0, ...montones.map(({ length }) => length));
  return Array.from({ length: rondas }, (_, ronda) =>
    montones.flatMap((monton) => monton.slice(ronda, ronda + 1)),
  ).flat();
}

/** Los mismos objetos en otro orden. */
export function poner(orden: Orden, fila: readonly Clase[], semilla: number): readonly Clase[] {
  switch (orden) {
    case 'juntas':
      return [...fila].sort((una, otra) => una - otra);
    case 'por-turno':
      return porTurno(fila);
    case 'al-azar':
      return barajar(crearAzar(semilla), fila).valor;
  }
}
