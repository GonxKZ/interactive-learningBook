/** El plano de la ciudad. Se mide en esquinas: de una a la siguiente hay 1. */
import type { Busqueda } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/busqueda.ts';
import {
  callesDe,
  CIUDAD,
  columnaDe,
  ESQUINAS,
  filaDe,
  MAXIMO,
  MINIMO,
} from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/ciudad.ts';
import type { Esquina } from '#dominio/instrumentos/ins-dijkstra-y-a-estrella/ciudad.ts';

const redondo = (numero: number): number => Math.round(numero * 1000) / 1000;

/** Las rápidas son las anchas. */
const [LA_MAS_ANCHA, LA_MAS_ESTRECHA] = [0.38, 0.07];
export const anchoDeCalle = (segundos: number): number =>
  redondo(LA_MAS_ANCHA - ((LA_MAS_ANCHA - LA_MAS_ESTRECHA) * (segundos - MINIMO)) / (MAXIMO - MINIMO));

const xDe = (esquina: Esquina): number => columnaDe(esquina) + 0.5;
const yDe = (esquina: Esquina): number => filaDe(esquina) + 0.5;

/** De una esquina a otra que está en su misma calle. */
const tramo = (una: Esquina, otra: Esquina): string =>
  `M${xDe(una)} ${yDe(una)}${filaDe(una) === filaDe(otra) ? `H${xDe(otra)}` : `V${yDe(otra)}`}`;

export interface Calles {
  readonly segundos: number;
  readonly ancho: number;
  readonly traza: string;
}

/** Las calles de la ciudad, juntas las que tardan lo mismo. */
export const CALLES: readonly Calles[] = Array.from({ length: MAXIMO - MINIMO + 1 }, (_, mas) => {
  const segundos = MINIMO + mas;
  const suyas = Array.from({ length: ESQUINAS }, (__, esquina) =>
    callesDe(esquina, CIUDAD)
      .filter((calle) => calle.segundos === segundos && calle.hacia > esquina)
      .map(({ hacia }) => tramo(esquina, hacia))
      .join(''),
  );
  return { segundos, ancho: anchoDeCalle(segundos), traza: suyas.join('') };
}).filter(({ traza }) => traza !== '');

/** El suelo de unas cuantas esquinas: el cuadrado que rodea a cada una. */
export const sueloDe = (esquinas: readonly Esquina[]): string =>
  esquinas.map((esquina) => `M${columnaDe(esquina)} ${filaDe(esquina)}h1v1h-1z`).join('');

/** De cada esquina cerrada, la calle por la que se llegó a ella. Juntas son un árbol que sale de A. */
export const arbolDe = ({ cerradas, desde }: Pick<Busqueda, 'cerradas' | 'desde'>): string =>
  cerradas
    .flatMap((esquina) => {
      const previa = desde[esquina] ?? null;
      return previa === null ? [] : [tramo(previa, esquina)];
    })
    .join('');

export const trazaDe = (camino: readonly Esquina[]): string =>
  camino.map((esquina, i) => `${i === 0 ? 'M' : 'L'}${xDe(esquina)} ${yDe(esquina)}`).join('');

/** Un muro: las esquinas cortadas, y unidas las que se tocan. */
export function muroDe(cortadas: readonly Esquina[]): string {
  const juntas = cortadas.flatMap((esquina) =>
    callesDe(esquina, CIUDAD)
      .filter(({ hacia }) => hacia > esquina && cortadas.includes(hacia))
      .map(({ hacia }) => tramo(esquina, hacia)),
  );
  return [...cortadas.map((esquina) => `M${xDe(esquina)} ${yDe(esquina)}h0`), ...juntas].join('');
}
