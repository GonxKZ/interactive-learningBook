/** Lo que se puede hacer en la mesa y lo que ocurre al hacerlo. */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { Numero } from './tipos.ts';

export type Accion =
  /** Suma los siguientes números de todas las listas. */
  | { readonly tipo: 'paso' }
  /** Suma uno solo. */
  | { readonly tipo: 'uno' }
  /** Vuelve a crear las listas con otro número en ese puesto. */
  | { readonly tipo: 'cambiar'; readonly puesto: number; readonly numero: Numero }
  /** `lista[una] == lista[otra]`. */
  | { readonly tipo: 'comparar'; readonly uno: number; readonly otro: number };

export interface Lectura {
  readonly id: IdPieza;
  readonly en: string;
  /** Líneas de 64 bytes que no se habían traído todavía. */
  readonly lineas: number;
}

export interface Igualdad {
  readonly id: IdPieza;
  readonly en: string;
  readonly iguales: boolean;
  /** Qué mira `==` en ese lenguaje. */
  readonly compara: 'direcciones' | 'numeros';
}

export type Suceso =
  | {
      readonly tipo: 'suma';
      /** Los puestos que se han leído, contados desde cero. */
      readonly desde: number;
      readonly hasta: number;
      /** El número leído, si ha sido uno solo. */
      readonly numero: Numero | 'varios';
      readonly lecturas: readonly Lectura[];
      readonly total: number;
      readonly quedan: boolean;
    }
  | {
      readonly tipo: 'compara';
      readonly uno: number;
      readonly otro: number;
      readonly numeros: readonly [Numero, Numero];
      readonly igualdades: readonly Igualdad[];
      /** Si ya se había comparado antes, no cambia nada. */
      readonly repetida: boolean;
    }
  | {
      readonly tipo: 'cambia';
      readonly puesto: number;
      readonly antes: Numero;
      readonly ahora: Numero;
      /** Lo que pide cada lista al montón, antes y después. */
      readonly listas: readonly {
        readonly id: IdPieza;
        readonly en: string;
        readonly antes: number;
        readonly ahora: number;
      }[];
    }
  | { readonly tipo: 'no-cabe'; readonly numero: Numero; readonly en: string }
  | { readonly tipo: 'no-existe'; readonly puesto: number; readonly cuantos: number }
  | { readonly tipo: 'igual'; readonly puesto: number; readonly numero: Numero }
  | { readonly tipo: 'acabado' };
