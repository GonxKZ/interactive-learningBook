/** Qué hay en la mesa `lab02/orden` y qué puede pasar en ella. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Sistema } from '../coherencia/tipos.ts';

export const NUCLEOS_COMO_MUCHO = 4;
export const VARIABLES_COMO_MUCHO = 4;
/** Entre todos los núcleos. Los órdenes posibles, que se prueban todos, crecen muy deprisa con ellas. */
export const INSTRUCCIONES_COMO_MUCHO = 12;
/** Los finales que se pueden imaginar. Cada uno es un hueco del tablero, y se dibujan todos. */
export const HUECOS_COMO_MUCHO = 256;

/**
 * `sc` es la consistencia secuencial: cada escritura llega a la memoria en el acto. `tso` es el modelo de los
 * x86: cada núcleo guarda las suyas en un búfer, y van saliendo por orden cuando les toca.
 */
export type Modelo = 'sc' | 'tso';

/** `variable` es el lugar que ocupa en la lista de la configuración. */
export type Instruccion =
  | { readonly tipo: 'escribir'; readonly variable: number; readonly valor: number }
  | { readonly tipo: 'leer'; readonly variable: number; readonly registro: string }
  /** `mfence`. */
  | { readonly tipo: 'barrera' }
  /** `xchg`, que lleva `lock` aunque no se escriba. El registro recibe lo que había; `null` si no se guarda. */
  | {
      readonly tipo: 'intercambiar';
      readonly variable: number;
      readonly valor: number;
      readonly registro: string | null;
    };

export interface Movimiento {
  readonly tipo: 'ejecutar' | 'vaciar';
  readonly nucleo: number;
}

export interface Configuracion {
  readonly modelo: Modelo;
  readonly variables: readonly string[];
  /** Lo que ejecuta cada núcleo, de arriba abajo. */
  readonly programas: readonly (readonly Instruccion[])[];
  /** Las variables que cuentan en el final, además de los registros. */
  readonly alFinal: readonly number[];
  /** Si se ven las cachés que hay detrás de los búferes, con sus líneas en MESI. */
  readonly conCaches: boolean;
  /** Lo que pasa si el lector no decide. Lo que en un momento no se puede hacer se deja para después. */
  readonly guion: readonly Movimiento[];
}

/** Una escritura del programa. La identifican su núcleo y su sitio en él. */
export interface Escritura {
  readonly nucleo: number;
  readonly instruccion: number;
  readonly variable: number;
  readonly valor: number;
}

/** Lo que hay en un registro y de dónde salió. */
export interface Lectura {
  readonly valor: number;
  readonly variable: number;
  readonly de: 'memoria' | 'bufer';
  /** La escritura que se leyó; `null` si nadie había escrito todavía. */
  readonly escritura: Escritura | null;
}

export interface Nucleo {
  /** Cuántas instrucciones ha ejecutado. */
  readonly hechas: number;
  /** Las escrituras que esperan, primero la más antigua. */
  readonly bufer: readonly Escritura[];
  /** Por orden de aparición en el programa. */
  readonly registros: readonly (Lectura | null)[];
}

export interface Maquina {
  readonly nucleos: readonly Nucleo[];
  /** De cada variable, la última escritura que ha salido de un búfer; `null` si sigue valiendo 0. */
  readonly visibles: readonly (Escritura | null)[];
}

/** Con qué valores acaba una ronda, en el orden de `columnasDe`. */
export type Valores = readonly number[];

export interface Estado {
  readonly configuracion: Configuracion;
  readonly maquina: Maquina;
  /** Las cachés que hay detrás de los búferes, si la escena las enseña. */
  readonly caches: Sistema | null;
  /** Lo que queda del guion. */
  readonly guion: readonly Movimiento[];
  /** Los finales a los que se ha llegado, por orden. Pasan de una ronda a la siguiente. */
  readonly conseguidos: readonly Valores[];
  readonly ronda: number;
}

export type Accion =
  | Movimiento
  /** Vuelve a empezar sin borrar los finales conseguidos. */
  | { readonly tipo: 'otra-ronda' };

export interface Suceso {
  readonly tipo: 'movimiento' | 'ronda' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly IdPieza[];
}
