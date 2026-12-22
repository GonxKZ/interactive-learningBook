import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Memoria } from './memoria.ts';
import type { Configuracion, Lista, Numero, Pareja } from './tipos.ts';

export interface Franja {
  readonly id: IdPieza;
  /** El lenguaje; si sale dos veces, el tipo de la lista. */
  readonly nombre: string;
  readonly lista: Lista;
  readonly memoria: Memoria;
  /** Lo que se ha sumado con lo que había en los bytes. */
  readonly suma: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly franjas: readonly Franja[];
  /** Cuántos números se han leído ya. Todas las listas van a la vez. */
  readonly leidos: number;
  readonly comparadas: readonly Pareja[];
}

export const quedanNumeros = ({ configuracion, leidos }: Estado): boolean =>
  leidos < configuracion.numeros.length;

export const yaComparada = ({ comparadas }: Estado, [uno, otro]: Pareja): boolean =>
  comparadas.some(([primero, segundo]) => primero === uno && segundo === otro);

/** La primera de las parejas de la escena que falta por comparar. */
export const parejaPendiente = (estado: Estado): Pareja | null =>
  estado.configuracion.parejas.find((pareja) => !yaComparada(estado, pareja)) ?? null;

export const numeroEn = ({ configuracion }: Estado, puesto: number): Numero =>
  configuracion.numeros[puesto] ?? null;
