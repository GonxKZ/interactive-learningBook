/** Lo que guarda el instrumento «cambio de base», lo que se le puede pedir y lo que ocurre al pedírselo. */
import type { Anchura, Bit } from './representacion.ts';

/**
 * Tres caminos entre dos formas de escribir un número:
 * - `restos`: del número a sus bits, dividiendo entre dos.
 * - `grupos`: de los bits al hexadecimal, de cuatro en cuatro.
 * - `pesos`: de los bits al número, sumando lo que pesa cada uno.
 */
export type Metodo = 'restos' | 'grupos' | 'pesos';

export interface ConfiguracionDeBase {
  readonly anchura: Anchura;
  /** Los bits, dichos como un número de 0 a 2ⁿ − 1. */
  readonly patron: number;
  readonly conSigno: boolean;
  readonly metodo: Metodo;
}

/** Un paso ya dado. */
export interface Fila {
  /** Lugar de la cifra que ha salido. */
  readonly lugar: number;
  /** Con qué se entra en el paso: lo que quedaba por dividir o lo que se llevaba sumado. */
  readonly entra: number;
  readonly cifra: number;
  /** Con qué se sale. */
  readonly queda: number;
}

export interface EstadoDeBase extends ConfiguracionDeBase {
  readonly filas: readonly Fila[];
}

export type AccionDeBase =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'cambiar-bit'; readonly lugar: number }
  | { readonly tipo: 'escribir'; readonly numero: number }
  | { readonly tipo: 'leer'; readonly conSigno: boolean }
  | { readonly tipo: 'anchura'; readonly anchura: Anchura }
  | { readonly tipo: 'usar'; readonly metodo: Metodo };

export type SucesoDeBase =
  | { readonly tipo: 'paso'; readonly metodo: Metodo; readonly fila: Fila; readonly peso: number }
  | {
      readonly tipo: 'terminada';
      readonly escrito: string;
      readonly resultado: string;
      readonly verbo: string;
    }
  | { readonly tipo: 'bit'; readonly lugar: number; readonly bit: Bit; readonly numero: number }
  | { readonly tipo: 'lugar-inexistente'; readonly anchura: Anchura }
  | { readonly tipo: 'escrito'; readonly numero: number; readonly bits: string }
  | { readonly tipo: 'no-cabe'; readonly anchura: Anchura }
  | { readonly tipo: 'leido'; readonly conSigno: boolean; readonly numero: number }
  | { readonly tipo: 'anchura'; readonly anchura: Anchura; readonly numero: number }
  | { readonly tipo: 'metodo'; readonly metodo: Metodo; readonly cambia: boolean };
