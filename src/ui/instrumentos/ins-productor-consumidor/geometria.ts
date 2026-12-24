/**
 * Un ábaco. Cada trozo que se pide al sistema es una varilla más, y en ella, su caja de cuatro bloques. La caja no
 * cambia de varilla, porque la memoria no se mueve: se corre hacia el hilo que reparte sus huecos.
 *
 * A lo ancho se cuenta en bloques y a lo alto, en varillas.
 */
import { motor } from '#dominio/instrumentos/ins-productor-consumidor/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-productor-consumidor/motor.ts';
import { BLOQUES_POR_TROZO } from '#dominio/instrumentos/ins-productor-consumidor/reparto.ts';
import type { Hilo, Sitio, Trozo } from '#dominio/instrumentos/ins-productor-consumidor/reparto.ts';
import type { Cabo, Enlace, Hoja } from '../comun/hilo.ts';

/** A la izquierda, el número de cada trozo. A los dos lados, por donde bajan los hilos de las listas. */
const NUMERO = 0.45;
const ORILLA = 0.33;
const ENTRE_CAJAS = 0.08;
export const INICIO = NUMERO + ORILLA;
export const ANCHO = INICIO + 2 * BLOQUES_POR_TROZO + ENTRE_CAJAS + ORILLA;
export const BLANCO = 0.3;

export const HOJA: Hoja = {
  blanco: BLANCO,
  orillas: {
    izquierda: [0.7, 0.35].map((parte) => NUMERO + ORILLA * parte),
    derecha: [0.3, 0.65].map((parte) => ANCHO - ORILLA + ORILLA * parte),
  },
  esquina: [0.15, 0.09],
};

/** Dónde empieza una caja, según de quién sea. */
export const cajaEn = (de: Trozo['de']): number =>
  INICIO + { 1: 0, global: 0.5, 2: 1 }[de] * (BLOQUES_POR_TROZO + ENTRE_CAJAS);

export function caboDe({ trozos }: Pick<Estado, 'trozos'>, { trozo, lugar }: Sitio): Cabo {
  return { fila: trozo - 1, x: cajaEn(trozos[trozo - 1]?.de ?? 'global') + lugar + 0.5 };
}

/** Las varillas de una escena: tantas como trozos llega a haber si nadie toca nada. */
export function varillasDe(configuracion: Configuracion, comoPoco: number): number {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return Math.max(comoPoco, estado.trozos.length);
}

export interface Lista {
  readonly id: string;
  readonly de: Hilo;
  readonly clase: 'lista' | 'buzon';
  /** De la cabeza hacia dentro. */
  readonly sitios: readonly Sitio[];
}

/** Las listas y los buzones que hay con este reparto. Con Hoard, ninguno. */
export function listasDe({ reparto, listas, buzones }: Estado): readonly Lista[] {
  if (reparto === 'hoard') return [];
  return ([1, 2] as const).flatMap((de): readonly Lista[] => [
    { id: `lista-${de}`, de, clase: 'lista', sitios: listas[de].toReversed() },
    ...(reparto === 'a-su-dueno'
      ? [{ id: `buzon-${de}`, de, clase: 'buzon', sitios: buzones[de].toReversed() } as const]
      : []),
  ]);
}

export const idDe = ({ trozo, lugar }: Sitio): string => `bloque-${trozo}-${lugar + 1}`;

export interface Eslabon extends Enlace {
  readonly de: string;
  readonly a: string;
  readonly lista: Lista;
  /** Dos huecos seguidos de la misma caja: el hilo va derecho de uno a otro. */
  readonly alLado: boolean;
}

/** Lo que se aparta del centro del bloque el hilo que llega, para no tocar al que sale por el otro lado de la caja. */
const APARTADO = 0.2;

/** El hilo de una lista, eslabón a eslabón, desde su cabeza. */
export function eslabonesDe(estado: Estado, lista: Lista, cabeza: Cabo): readonly Eslabon[] {
  const [lado, haciaSuLado] =
    lista.de === 1 ? (['izquierda', -APARTADO] as const) : (['derecha', APARTADO] as const);
  return lista.sitios.map((sitio, lugar) => {
    const antes = lista.sitios[lugar - 1];
    const centro = caboDe(estado, sitio);
    if (antes === undefined) {
      const hacia = { ...centro, x: centro.x + haciaSuLado };
      return { de: lista.id, a: idDe(sitio), lista, lado, desde: cabeza, hacia, alLado: false };
    }
    const alLado = antes.trozo === sitio.trozo && Math.abs(antes.lugar - sitio.lugar) === 1;
    const hacia = alLado ? centro : { ...centro, x: centro.x - haciaSuLado };
    return { de: idDe(antes), a: idDe(sitio), lista, lado, desde: caboDe(estado, antes), hacia, alLado };
  });
}
