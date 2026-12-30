/** Qué se ve de cada marco y de cada página, qué se le puede pedir a cada una y qué viaja en cada paso. */
import {
  MARCOS_POR_BLOQUE,
  siguienteMovimiento,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Movimiento, Ocupante } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type {
  Accion,
  Estado,
  Region,
  Suceso,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

export const letraDe = (region: number): string => 'ABCD'.charAt(region);

export const idDeOcupante = (ocupante: Ocupante): string =>
  ocupante.de === 'tuya' ? `tuya-${ocupante.region}-${ocupante.pagina}` : `${ocupante.de}-${ocupante.n}`;

/** Una página del proceso: escrita, traída con el bloque sin que nadie la pidiera, o sin marco. */
export type ComoEsta = 'usada' | 'sin-usar' | 'sin-marco';

export function comoEsta({ forma, tocadas }: Region, pagina: number): ComoEsta {
  if (tocadas.includes(pagina)) return 'usada';
  return forma === 'enorme' ? 'sin-usar' : 'sin-marco';
}

/** Dónde tiene sus páginas una región y, si es en un bloque, cómo lo tiene. */
export function dondeEsta({ forma, bloque }: Region): {
  readonly donde: string;
  readonly como: string | null;
} {
  if (bloque !== null)
    return { donde: `bloque ${bloque}`, como: forma === 'enorme' ? 'página enorme' : 'reservado' };
  return { donde: forma === 'pequenas' ? 'páginas sueltas' : 'sin marcos', como: null };
}

export interface Apuntada {
  readonly region: number;
  readonly pagina: number;
  /** Escribir en ella o, si ya está escrita, soltarla. */
  readonly accion: Accion;
  readonly rotulo: string;
}

/** La página que señala la tira, que recorre todas las regiones seguidas. */
export function apuntadaEn({ regiones }: Estado, lugar: number): Apuntada | null {
  const [region, pagina] = [Math.floor(lugar / MARCOS_POR_BLOQUE), lugar % MARCOS_POR_BLOQUE];
  const suya = regiones[region];
  if (suya === undefined) return null;
  const escrita = comoEsta(suya, pagina) === 'usada';
  return {
    region,
    pagina,
    accion: { tipo: escrita ? 'soltar' : 'tocar', region, pagina },
    rotulo: `${escrita ? 'suelta' : 'escribe en'} ${letraDe(region)}${pagina}`,
  };
}

const bloquesCon = ({ regiones }: Estado, forma: Region['forma']): readonly number[] =>
  regiones.flatMap((region) => (region.forma === forma && region.bloque !== null ? [region.bloque] : []));

/** Lo que haría ahora la compactación: qué página coge por abajo y en qué hueco la deja por arriba. */
export const loQueSeMoveria = (estado: Estado): Movimiento | null =>
  siguienteMovimiento(estado.marcos, bloquesCon(estado, 'reservada'), bloquesCon(estado, 'enorme'));

/** Una página pequeña va a su marco, y un bloque que se entrega o se aparta, a su región. */
export const viajesDe = (sucesos: readonly Suceso[]): readonly Viaje[] =>
  sucesos.flatMap((suceso) => {
    if (suceso.tipo === 'pagina-pequena' || suceso.tipo === 'en-su-sitio') {
      const { region, marco, pagina } = suceso;
      return [{ desde: `region-${region}`, hacia: `marco-${marco}`, que: `${letraDe(region)}${pagina}` }];
    }
    if (suceso.tipo === 'pagina-enorme' || suceso.tipo === 'reserva') {
      const { bloque, region } = suceso;
      // Sale de su primer marco: entre el bloque y la región ya hay una flecha pequeña, y el dato iría por ella.
      const desde = `marco-${bloque * MARCOS_POR_BLOQUE}`;
      return [{ desde, hacia: `region-${region}`, que: `bloque ${bloque}` }];
    }
    return [];
  });
