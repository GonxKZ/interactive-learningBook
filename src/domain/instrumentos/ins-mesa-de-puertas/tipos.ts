/** Lo que se elige, lo que se guarda, lo que se puede hacer y lo que puede pasar en la mesa de puertas. */
import type { Averia, Averias, Bit, Lecturas } from '../../circuitos/conduccion.ts';
import type { Caja, Casilla, Tablero, Terminal } from '../../circuitos/red.ts';

export interface Configuracion {
  readonly tablero: Tablero;
  /** Cajas que hacen falta además de las de la biblioteca. */
  readonly cajas: readonly Caja[];
  /** Lo que hay en las entradas al empezar. */
  readonly entradas: Readonly<Record<string, Bit>>;
  readonly averias: Averias;
  /** Acciones que la mesa va haciendo sola antes de probar el circuito: así se ve construir una puerta. */
  readonly guion: readonly Accion[];
  /** Filas de la tabla que se prueban después, en este orden. El orden importa si algo queda al aire. */
  readonly filas: readonly number[];
}

/** Lo que se leyó en una salida. Si no es firme, nadie la sujetaba: es la carga que quedó de antes. */
export interface Leido {
  readonly bit: Bit | null;
  readonly firme: boolean;
}

export interface FilaApuntada {
  readonly fila: number;
  readonly salidas: readonly Leido[];
}

export interface Estado {
  readonly tablero: Tablero;
  readonly cajas: readonly Caja[];
  /** Milivoltios en cada entrada. */
  readonly entradas: Readonly<Record<string, number>>;
  readonly lecturas: Lecturas;
  readonly averias: Averias;
  /** Otro paso no cambiaría nada. */
  readonly quieto: boolean;
  readonly guion: readonly Accion[];
  readonly porVer: readonly number[];
  /** Lo apuntado hasta ahora, por orden de fila. */
  readonly tabla: readonly FilaApuntada[];
  /** El lector ha cambiado el circuito por su cuenta. */
  readonly tocado: boolean;
}

export type Accion =
  | { readonly tipo: 'entrada'; readonly entrada: string; readonly mv: number }
  | { readonly tipo: 'fila'; readonly numero: number }
  | { readonly tipo: 'paso' | 'asienta' | 'apunta' }
  | { readonly tipo: 'coloca'; readonly clase: string; readonly en: Casilla }
  | { readonly tipo: 'quita'; readonly pieza: string }
  | { readonly tipo: 'mueve'; readonly pieza: string; readonly en: Casilla }
  | { readonly tipo: 'cablea' | 'corta'; readonly desde: Terminal; readonly hasta: Terminal }
  | { readonly tipo: 'encierra'; readonly caja: string; readonly nombre: string }
  | { readonly tipo: 'averia'; readonly interruptor: string; readonly averia: Averia | null };

/** Un hilo que ha cambiado, ya contado: «sube a 1». */
export interface Cambio {
  readonly hilo: string;
  readonly que: string;
}

export type Suceso =
  | { readonly tipo: 'no-procede'; readonly motivo: string }
  | {
      readonly tipo: 'avanza';
      readonly puertas: number;
      /** Los hilos que están a la vista en la mesa. */
      readonly cambios: readonly Cambio[];
      /** Cuántos más han cambiado dentro de las cajas. */
      readonly dentro: number;
      readonly quieto: boolean;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'cambia-entrada'; readonly texto: string; readonly piezas: readonly string[] }
  | {
      readonly tipo: 'apuntada';
      readonly fila: string;
      readonly salidas: string;
      readonly firme: boolean;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'construye'; readonly texto: string; readonly piezas: readonly string[] };
