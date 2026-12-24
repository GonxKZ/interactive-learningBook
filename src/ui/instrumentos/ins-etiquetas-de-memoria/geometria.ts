/** Qué se ve de cada byte, de cada grano y de cada puntero. Todo sale del estado: aquí solo se junta. */
import {
  equivocados,
  GRANO,
  NOMBRES,
  punteroDe,
} from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Estado, Puntero } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Suceso } from '#dominio/instrumentos/ins-etiquetas-de-memoria/motor.ts';
import { idDeGrano } from '#dominio/instrumentos/ins-etiquetas-de-memoria/narracion.ts';

export type Uso = Extract<Suceso, { tipo: 'usado' }>;

/** El uso que se acaba de hacer, si el paso ha sido un uso. */
export const usoDe = (sucesos: readonly Suceso[]): Uso | null =>
  sucesos.findLast((suceso) => suceso.tipo === 'usado') ?? null;

/** Lo que hace el procesador: dejar pasar lo bueno, avisar o no enterarse. */
export function veredicto({ caso }: Uso): 'bien' | 'avisa' | 'calla' {
  if (caso === 'bien') return 'bien';
  return caso.endsWith('avisa') ? 'avisa' : 'calla';
}

export interface GranoDibujado {
  readonly id: string;
  readonly etiqueta: number;
  readonly dueno: string | null;
  /** De cada byte, si es del bloque, si sobra al final de su grano o si está libre. */
  readonly bytes: readonly ('suyo' | 'sobra' | 'libre')[];
  /** Cuál de los suyos se acaba de usar. */
  readonly usado: number | null;
}

export function granosDibujados(estado: Estado, uso: Uso | null): readonly GranoDibujado[] {
  return estado.granos.map(({ etiqueta, dueno }, cual) => {
    const puntero = dueno === null ? undefined : punteroDe(estado, dueno);
    const suyos = puntero === undefined ? 0 : puntero.bytes - (cual - puntero.grano) * GRANO;
    return {
      id: idDeGrano(cual),
      etiqueta,
      dueno,
      bytes: Array.from({ length: GRANO }, (_, byte) => {
        if (puntero === undefined) return 'libre';
        return byte < suyos ? 'suyo' : 'sobra';
      }),
      usado: uso?.grano === cual ? ((uso.byte % GRANO) + GRANO) % GRANO : null,
    };
  });
}

/** Los cuatro bits de una etiqueta, del que más vale al que menos. */
export const bitsDe = (etiqueta: number): readonly boolean[] =>
  [8, 4, 2, 1].map((peso) => Math.floor(etiqueta / peso) % 2 === 1);

/** Los punteros que hay y el sitio de los que vendrán, para que el dibujo no crezca al pedirlos. */
export function sitiosDePunteros(estado: Estado): readonly (Puntero | null)[] {
  const porPedir = estado.guion.slice(estado.hechas).filter(({ tipo }) => tipo === 'pedir').length;
  const sitios = Math.min(estado.punteros.length + porPedir, NOMBRES.length);
  return Array.from({ length: sitios }, (_, lugar) => estado.punteros[lugar] ?? null);
}

/** Uno por cada uso equivocado, en orden: si el procesador se ha callado. */
export const historialDe = (estado: Estado): readonly boolean[] =>
  equivocados(estado).map(({ coincide }) => coincide);
