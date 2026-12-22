/** Lo que se puede hacer en la mesa y lo que se cuenta de cada cosa que pasa. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { TipoDeFigura } from '../comun/figuras.ts';
import type { Funcion, Idea } from './tipos.ts';

export type Accion =
  /** Un movimiento en cada franja que no haya acabado la llamada en curso. */
  | { readonly tipo: 'paso' }
  /** Todos los movimientos que quedan de la llamada en curso, o la siguiente entera. */
  | { readonly tipo: 'llamada' }
  | { readonly tipo: 'avanzar'; readonly franja: IdPieza }
  /** El lector hace de procesador: toca lo que cree que se lee ahora o la función a la que se salta. */
  | { readonly tipo: 'tocar'; readonly pieza: IdPieza };

export interface Dato {
  readonly registro: string | null;
  /** El valor que queda en el registro, ya escrito. */
  readonly valor: string;
  /** Cómo se llama la palabra que se ha leído; nulo si ahí no hay ninguna. */
  readonly palabra: string | null;
  /** El valor tal como estaba en la memoria. */
  readonly leido: string;
  /** Qué hay en esa dirección, si es la de algo con nombre. */
  readonly lleva: string | null;
}

interface EnFranja {
  /** Cómo se llama la franja: el lenguaje y, si sale dos veces, también cómo se llama en ella. */
  readonly en: string;
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | (EnFranja & {
      readonly tipo: 'lee';
      readonly idea: Idea;
      /** Qué puesto ocupa en su lista, contando desde uno. */
      readonly numero: number;
      readonly figura: TipoDeFigura;
      readonly datos: readonly Dato[];
    })
  | (EnFranja & {
      readonly tipo: 'salta';
      readonly funcion: string;
      /** Nulo si en esa dirección no hay ninguna. */
      readonly papel: Funcion['papel'] | null;
      /** Lo que se deja apuntado en un registro antes de saltar. */
      readonly deja: readonly { readonly registro: string; readonly lleva: string }[];
    })
  | (EnFranja & {
      readonly tipo: 'resta';
      readonly cuanto: number;
      readonly valor: string;
      readonly funcion: string;
    })
  | (EnFranja & {
      readonly tipo: 'calcula';
      readonly funcion: string;
      readonly figura: TipoDeFigura;
      readonly enElBucle: boolean;
      readonly campos: readonly {
        readonly nombre: string;
        readonly valor: number;
        /** Lo que hay de verdad en esa dirección, si no es el campo que se esperaba. */
        readonly enSuLugar: string | null;
      }[];
      readonly area: number;
      readonly suma: number;
    })
  | { readonly tipo: 'espera'; readonly en: string }
  | {
      readonly tipo: 'no-es-esa';
      readonly en: string;
      readonly tocada: string;
      /** Lo que hay en los registros, que es con lo que se puede llegar a algún sitio. */
      readonly registros: readonly { readonly registro: string; readonly lleva: string }[];
      readonly falta: 'leer' | 'saltar' | 'calcular' | 'restar' | 'nada';
    }
  | { readonly tipo: 'no-existe'; readonly pieza: IdPieza }
  | { readonly tipo: 'acabado' };
