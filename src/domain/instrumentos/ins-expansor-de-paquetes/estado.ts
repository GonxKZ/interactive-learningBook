/** Una expresión con paquetes y por dónde va el reparto. */
import type { Nodo } from './arbol.ts';

export interface Configuracion {
  /** La expresión, tal como se escribe. El paquete se llama siempre `n`. */
  readonly texto: string;
  readonly elementos: readonly string[];
}

export interface Estado extends Configuracion {
  readonly arbol: Nodo;
  /** Las copias que se han hecho. */
  readonly hechas: number;
  /** Si se ha topado con un plegado de un paquete vacío y sin valor inicial. */
  readonly roto: boolean;
}

export interface Accion {
  readonly tipo: 'repartir';
}

export type Suceso =
  | {
      readonly tipo: 'copia';
      readonly patron: string;
      readonly con: string;
      readonly copia: string;
      readonly quedan: number;
      readonly enPlegado: boolean;
      /** Si es la primera de su expansión. */
      readonly primera: boolean;
    }
  | { readonly tipo: 'vacio'; readonly patron: string; readonly enPlegado: boolean }
  | { readonly tipo: 'no-compila'; readonly patron: string }
  | { readonly tipo: 'acabado' };
