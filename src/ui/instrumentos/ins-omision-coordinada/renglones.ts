/** Dónde cae cada cosa: la prueba se escribe en renglones de huecos, uno por cada petición que tocaba. */
import { momento } from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';

/** Un rato, o la parte de él que cabe en un renglón. Va de 0 a 1, que es el renglón entero. */
export interface Trozo {
  readonly renglon: number;
  readonly desde: number;
  readonly hasta: number;
}

export const huecosDe = ({ dura, cada }: Configuracion): number => Math.ceil(dura / cada);

export const renglonesDe = (configuracion: Configuracion, porRenglon: number): number =>
  Math.ceil(huecosDe(configuracion) / porRenglon);

/**
 * El hueco de una petición, según desde cuándo la cuente el cliente. Entre una y la siguiente pasa por lo menos lo que
 * dura un hueco, así que nunca caen dos en el mismo.
 */
export const huecoDe = (cuando: number, { cada }: Configuracion): number => Math.floor(cuando / cada);

/** Los huecos en los que tocaba pedir y nadie ha pedido. */
export function huecosVacios(estado: Estado): readonly number[] {
  const { configuracion, peticiones } = estado;
  if (peticiones.length === 0) return [];
  const ocupados = new Set(peticiones.map(({ desde }) => huecoDe(desde, configuracion)));
  const hastaAhora = huecoDe(momento(estado), configuracion) + 1;
  return Array.from({ length: hastaAhora }, (_, hueco) => hueco).filter((hueco) => !ocupados.has(hueco));
}

const ENUMERACION = new Intl.ListFormat('es');

/** De qué milisegundo a cuál ha estado parado, con todas las veces que lo haya parado el lector. */
export const cuandoPara = ({ paradas }: Estado): string =>
  paradas.length === 0
    ? 'sin parar'
    : `parado ${ENUMERACION.format(paradas.map(({ desde, hasta }) => `${desde}-${hasta}`))}`;

/** Parte un rato por donde acaban los renglones. Lo que pasa cuando la prueba ya ha acabado no se dibuja. */
export function partir(
  { desde, hasta }: { readonly desde: number; readonly hasta: number },
  configuracion: Configuracion,
  porRenglon: number,
): readonly Trozo[] {
  const largo = configuracion.cada * porRenglon;
  return Array.from({ length: renglonesDe(configuracion, porRenglon) }, (_, renglon) => ({
    renglon,
    desde: Math.max(0, desde / largo - renglon),
    hasta: Math.min(1, hasta / largo - renglon),
  })).filter((trozo) => trozo.hasta > trozo.desde);
}
