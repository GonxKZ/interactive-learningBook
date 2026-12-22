/** Qué hay en cada hueco de la bandeja y qué se le puede hacer a cada página del proceso. */
import {
  bloqueDe,
  MARCOS_POR_BLOQUE,
  siguienteMovimiento,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Movimiento, Ocupante } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Accion, Estado, Region } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';

/** Los huecos de una bandeja se leen de izquierda a derecha y de arriba abajo, en filas de cuatro. */
export const LADO = Math.sqrt(MARCOS_POR_BLOQUE);

export interface Sitio {
  readonly bloque: number;
  readonly columna: number;
  readonly fila: number;
}

export function sitioDelMarco(marco: number): Sitio {
  const dentro = marco % MARCOS_POR_BLOQUE;
  return { bloque: bloqueDe(marco), columna: dentro % LADO, fila: Math.floor(dentro / LADO) };
}

export const letraDe = (region: number): string => 'ABCD'.charAt(region);

export const idDeOcupante = (ocupante: Ocupante): string =>
  ocupante.de === 'tuya' ? `tuya-${ocupante.region}-${ocupante.pagina}` : `${ocupante.de}-${ocupante.n}`;

/** Una página del proceso: escrita, traída con el bloque sin que nadie la pidiera, o sin marco. */
export type ComoEsta = 'usada' | 'sin-usar' | 'sin-marco';

export function comoEsta({ forma, tocadas }: Region, pagina: number): ComoEsta {
  if (tocadas.includes(pagina)) return 'usada';
  return forma === 'enorme' ? 'sin-usar' : 'sin-marco';
}

/** Tocar una página escribe en ella. Si ya está escrita, la suelta. */
export const alTocar = (region: number, pagina: number, esta: ComoEsta): Accion => ({
  tipo: esta === 'usada' ? 'soltar' : 'tocar',
  region,
  pagina,
});

const bloquesCon = ({ regiones }: Estado, forma: Region['forma']): readonly number[] =>
  regiones.flatMap((region) => (region.forma === forma && region.bloque !== null ? [region.bloque] : []));

/** Lo que haría ahora la compactación: qué página coge por abajo y en qué hueco la deja por arriba. */
export const loQueSeMoveria = (estado: Estado): Movimiento | null =>
  siguienteMovimiento(estado.marcos, bloquesCon(estado, 'reservada'), bloquesCon(estado, 'enorme'));
