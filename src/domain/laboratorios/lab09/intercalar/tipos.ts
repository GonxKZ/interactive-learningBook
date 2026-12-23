/** Lo que guarda la mesa `intercalar`: su configuración, su estado, sus acciones y sus sucesos. */
import type { Motivo, Salto } from './ejecucion.ts';
import type { Ejecucion, IdEvento } from './grafo.ts';
import type { Regla } from './ordenes.ts';
import type { Orden, Programa } from './programa.ts';

export interface Configuracion {
  readonly programa: Programa;
  /** Quién decide lo que se puede leer: el lenguaje, una máquina o el simple turno. */
  readonly regla: Regla;
  /** Finales que busca el piloto automático: va al primero de la lista al que todavía se pueda llegar. */
  readonly metas: readonly string[];
}

export interface Estado extends Configuracion {
  readonly ejecucion: Ejecucion;
}

export type Accion =
  /**
   * Un hilo hace su siguiente línea. `con` es la escritura de la que lee o detrás de la que escribe; con
   * `null` vale si no hay nada que elegir.
   */
  | { readonly tipo: 'avanzar'; readonly hilo: number; readonly con: IdEvento | null }
  /** Un hilo hace todo lo que le queda, leyendo siempre lo más reciente. */
  | { readonly tipo: 'terminar'; readonly hilo: number };

interface DeUnaLinea {
  readonly hilo: number;
  readonly linea: number;
}

export type Suceso =
  | (DeUnaLinea & {
      readonly tipo: 'escribe';
      readonly variable: string;
      readonly valor: number;
      /** La escritura que ya estaba y que queda detrás de esta; `null` si es la última. */
      readonly delanteDe: IdEvento | null;
    })
  | (DeUnaLinea & {
      readonly tipo: 'lee';
      readonly variable: string;
      readonly valor: number;
      readonly fuente: IdEvento;
      /** Registro que cambia de valor; `null` si la línea no guarda lo leído o ya valía eso. */
      readonly registro: string | null;
      /** Ya hay escrituras posteriores a la que ha leído. */
      readonly atrasada: boolean;
      /** Era un bucle de espera, y con este valor sale. */
      readonly sale: boolean;
    })
  | (DeUnaLinea & {
      readonly tipo: 'lee-y-escribe';
      readonly variable: string;
      readonly leido: number;
      readonly escrito: number;
      readonly fuente: IdEvento;
      readonly registro: string | null;
    })
  | (DeUnaLinea & { readonly tipo: 'pasa-valla'; readonly orden: Orden })
  | (DeUnaLinea & {
      readonly tipo: 'toma' | 'suelta';
      readonly cerrojo: string;
      readonly fuente: IdEvento | null;
    })
  | (DeUnaLinea & { readonly tipo: 'se-sincroniza'; readonly con: IdEvento })
  | ({ readonly tipo: 'salta'; readonly hilo: number } & Salto)
  | {
      readonly tipo: 'carrera';
      readonly primera: IdEvento;
      readonly segunda: IdEvento;
      readonly variable: string;
    }
  | {
      readonly tipo: 'acaba';
      readonly final: string;
      /** Hilos que se esperan unos a otros en círculo; vacío si no los hay. */
      readonly circulo: readonly number[];
    }
  /** Solo quedan hilos que esperan, y con lo último que hay no sale ninguno. */
  | {
      readonly tipo: 'da-vueltas';
      readonly esperan: readonly { readonly hilo: number; readonly lugar: string }[];
    }
  /** Lo que se ha intentado y no procede. */
  | (DeUnaLinea & {
      readonly tipo: 'no-puede';
      readonly variable: string;
      /** Lo que habría leído, o lo que habría escrito si la línea no lee. */
      readonly valor: number;
      readonly lee: boolean;
      readonly regla: Regla;
      readonly motivo: Motivo;
    })
  | (DeUnaLinea & {
      readonly tipo: 'cerrojo-ocupado';
      readonly cerrojo: string;
      /** Quién lo tenía en ese momento; `null` si el estorbo es otro. */
      readonly dueno: number | null;
      readonly regla: Regla;
      readonly motivo: Motivo;
    })
  | (DeUnaLinea & { readonly tipo: 'hay-que-elegir'; readonly valores: readonly number[] })
  | (DeUnaLinea & { readonly tipo: 'espera'; readonly lugar: string })
  | { readonly tipo: 'ya-ha-terminado'; readonly hilo: number }
  | { readonly tipo: 'no-existe'; readonly hilo: number }
  | { readonly tipo: 'sin-significado' };
