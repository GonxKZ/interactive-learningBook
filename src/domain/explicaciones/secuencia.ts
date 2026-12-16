/**
 * Quién le dice qué a quién, y cuándo: hilos, núcleos, procesos o máquinas que se comunican.
 * El tiempo avanza hacia abajo y no tiene unidades, salvo que se indiquen.
 */
import type { Cita, IdSecuencia, IdTermino } from '../compartido/identificadores.ts';

export interface Participante {
  readonly id: string;
  readonly nombre: string;
  readonly queEs: string;
  readonly termino?: IdTermino;
}

/** Algo que sale de un participante y llega a otro, o se pierde por el camino. */
export interface Intercambio {
  readonly id: string;
  readonly de: string;
  readonly a: string;
  readonly sale: number;
  /** `null` si nunca llega. */
  readonly llega: number | null;
  readonly texto: string;
  /** Por qué se envía y qué cambia al recibirlo. */
  readonly explicacion: string;
}

/** Lo que un participante está haciendo durante un intervalo. */
export interface Actividad {
  readonly id: string;
  readonly de: string;
  readonly desde: number;
  readonly hasta: number;
  readonly texto: string;
  readonly explicacion: string;
  /** Esperar también es una actividad, y suele ser la que importa. */
  readonly espera: boolean;
}

export interface Secuencia {
  readonly id: IdSecuencia;
  readonly titulo: string;
  readonly unidadDeTiempo: string | null;
  readonly participantes: readonly [Participante, Participante, ...Participante[]];
  readonly intercambios: readonly Intercambio[];
  readonly actividades: readonly Actividad[];
  readonly citas: readonly Cita[];
}
