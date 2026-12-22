/** Lo que se puede hacer en la mesa y lo que ocurre al hacerlo. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Compilador, Tipo } from './tipos.ts';

export type Accion =
  /** Se compila la llamada siguiente en todos los compiladores. */
  | { readonly tipo: 'paso' }
  /** Se juntan los archivos en un programa. */
  | { readonly tipo: 'enlazar' }
  /** El lector escribe otra llamada, al final de un archivo. */
  | { readonly tipo: 'usar'; readonly archivo: number; readonly con: Tipo };

/** Lo que ha hecho cada compilador con una llamada. */
export type Resultado = {
  readonly compilador: Compilador;
  readonly en: string;
  readonly piezas: readonly IdPieza[];
} & (
  | { readonly hace: 'copia'; readonly simbolo: string; readonly bytes: number }
  | { readonly hace: 'reutiliza'; readonly simbolo: string }
  | { readonly hace: 'convierte'; readonly clase: string; readonly cajas: number }
);

export type Suceso =
  | {
      readonly tipo: 'compila';
      readonly archivo: number;
      /** Cómo se llama la función en el código. */
      readonly con: Tipo;
      readonly resultados: readonly Resultado[];
    }
  | {
      readonly tipo: 'enlaza';
      readonly programas: readonly {
        readonly compilador: Compilador;
        readonly en: string;
        readonly piezas: readonly IdPieza[];
        readonly habia: number;
        readonly quedan: number;
        readonly bytesTirados: number;
      }[];
    }
  | { readonly tipo: 'escribe'; readonly archivo: number; readonly con: Tipo; readonly desenlaza: boolean }
  | { readonly tipo: 'faltan-usos'; readonly cuantos: number }
  | { readonly tipo: 'no-se-puede'; readonly archivo: number }
  | { readonly tipo: 'lleno'; readonly maximo: number }
  | { readonly tipo: 'acabado' };
