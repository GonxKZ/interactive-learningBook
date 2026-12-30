/** Un tipo y los trozos suyos que ya se han contado. */
import type { Tipo } from './tipos.ts';

export interface Configuracion {
  readonly texto: string;
}

export interface Estado extends Configuracion {
  readonly tipo: Tipo;
  /** De los que hay que contar, cuántos lo están. Van de dentro afuera. */
  readonly contados: number;
}

export interface Accion {
  readonly tipo: 'contar';
}

export type Suceso =
  | {
      readonly tipo: 'contado';
      readonly clase: Tipo['clase'];
      readonly escrito: string;
      readonly cuenta: string;
      readonly total: string;
      readonly lugar: number;
    }
  | { readonly tipo: 'acabado' };
