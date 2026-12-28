/** Un símbolo, la línea en la que está, si la hay, y lo que se ha contestado a la clave. */

export const SIMBOLOS = [
  'asterisco',
  'ampersand',
  'dobles',
  'angulos',
  'corchetes',
  'parentesis',
  'llaves',
  'puntos',
  'apellido',
  'flecha',
  'suspensivos',
] as const;
export type Simbolo = (typeof SIMBOLOS)[number];

/** Las líneas que se dan para identificar. */
export const PROBLEMAS = ['primer-asterisco', 'segundo-asterisco', 'vacia', 'tres'] as const;
export type Problema = (typeof PROBLEMAS)[number];

export interface Configuracion {
  readonly simbolo: Simbolo;
  /** Sin ninguna, contesta el lector mirando la suya. */
  readonly problema: Problema | null;
}

export interface Estado extends Configuracion {
  /** Qué respuesta se ha elegido en cada pregunta, contando desde cero. */
  readonly camino: readonly number[];
}

export interface Accion {
  readonly tipo: 'contestar';
  readonly cual: number;
}

export type Suceso =
  | {
      readonly tipo: 'contestada';
      readonly pregunta: string;
      readonly dice: string;
      /** Los oficios que quedan descartados con esta respuesta. */
      readonly fuera: readonly string[];
      readonly quedan: number;
      /** El que sale, si ya no hay más preguntas. */
      readonly sale: string | null;
      /** La línea que se ha dado, si la hay, y si es su oficio el que ha salido. */
      readonly problema: Problema | null;
      readonly acierta: boolean | null;
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };
