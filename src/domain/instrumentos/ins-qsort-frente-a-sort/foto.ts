/** Lo que se ve en cada paso: la última pareja que se ha comparado y cómo está todo mientras se compara. */
import { LISTAS } from './estado.ts';
import type { Estado, Pareja } from './estado.ts';
import { ordenar } from './ordenar.ts';
import type { Orden } from './ordenar.ts';

export interface Foto extends Pick<Pareja, 'array' | 'aparte'> {
  readonly orden: Orden;
  /** `null` antes de empezar y cuando ya están todas en su sitio. */
  readonly pareja: Pareja | null;
  readonly acabado: boolean;
  readonly comparaciones: number;
  /** Las veces que se sale de la función que ordena para preguntar. */
  readonly llamadas: number;
}

const NADA = Array.from({ length: 8 }, () => null);

export function fotoDe(estado: Estado): Foto {
  const orden = ordenar(estado);
  const { parejas, final } = orden;
  const pareja = parejas[estado.pasos - 1] ?? null;
  const acabado = estado.pasos > parejas.length;
  const comparaciones = Math.min(estado.pasos, parejas.length);
  return {
    orden,
    pareja,
    acabado,
    comparaciones,
    llamadas: estado.manera === 'sort' ? 0 : comparaciones,
    array: acabado ? final : (pareja?.array ?? LISTAS[estado.lista]),
    aparte: pareja?.aparte ?? NADA,
  };
}

/** Las parejas y un paso más, en el que se colocan las que faltaban. */
export const pasosDe = (estado: Estado): number => ordenar(estado).parejas.length + 1;
