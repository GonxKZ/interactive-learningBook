/**
 * Por dónde va cada una de las cuatro en su calle. Las estaciones están siempre en el mismo sitio, y quien no para en una da
 * un rodeo por debajo.
 */
import type { Parada } from '#dominio/instrumentos/ins-semanticas-de-evaluacion/motor.ts';

/** Las estaciones, de izquierda a derecha. */
export const ESTACIONES = ['llama', 'mira', 'manejador', 'cuerpo', 'sigue'] as const;

/** Dónde se queda cada parada, contando en estaciones. Las que son un final están a mitad de camino de la siguiente. */
const SITIOS: Readonly<Record<Parada, number>> = {
  llama: 0,
  mira: 1,
  manejador: 2,
  cuerpo: 3,
  atrapa: 3,
  sigue: 4,
  acaba: 2.5,
  cae: 1.5,
};
export const sitioDe = (parada: Parada): number => SITIOS[parada];
export const esFinal = (parada: Parada): boolean => parada === 'acaba' || parada === 'cae';

/** Si al ir de una a otra se salta alguna estación, o va a la excepción, que se atrapa por debajo. */
export const daRodeo = (de: Parada, a: Parada): boolean =>
  a === 'atrapa' || de === 'atrapa' || SITIOS[a] - SITIOS[de] > 1;

export interface Punto {
  readonly x: number;
  /** 0 en la calle y 1 en el rodeo. */
  readonly y: 0 | 1;
}
const alturaDe = (parada: Parada): 0 | 1 => (parada === 'atrapa' ? 1 : 0);
/** Lo que se tarda en bajar al rodeo y en volver a subir. */
const RAMPA = 0.4;

/** Los puntos por los que pasa el rastro, desde la llamada. */
export function rastroDe(camino: readonly Parada[]): readonly Punto[] {
  return camino.flatMap((parada, i): readonly Punto[] => {
    const antes = camino[i - 1];
    const aqui: Punto = { x: SITIOS[parada], y: alturaDe(parada) };
    if (antes === undefined || !daRodeo(antes, parada)) return [aqui];
    return [
      ...(antes === 'atrapa' ? [] : [{ x: SITIOS[antes] + RAMPA, y: 1 } as const]),
      ...(parada === 'atrapa' ? [] : [{ x: SITIOS[parada] - RAMPA, y: 1 } as const]),
      aqui,
    ];
  });
}
