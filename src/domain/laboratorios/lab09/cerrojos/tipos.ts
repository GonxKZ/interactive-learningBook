/** Lo que la mesa `cerrojos` recuerda, lo que se le puede pedir y lo que cuenta. */
import type { Algoritmo, Registros } from './programa.ts';

/**
 * Cómo llegan las escrituras a los demás. `en-orden`: en el acto, como si los hilos se turnaran. `x86`: un
 * `store` que no sea `seq_cst` se queda en el búfer de su núcleo, y llega más tarde y por orden (x86-TSO).
 */
export type Memoria = 'en-orden' | 'x86';

/** Lo que puede buscar el lector: que entren dos a la vez, o que todos se queden esperando para siempre. */
export type Meta = 'dos-dentro' | 'atasco';

export interface Configuracion {
  readonly algoritmo: Algoritmo;
  readonly memoria: Memoria;
  /** A dónde va el piloto por el camino más corto. Si no se puede llegar, avanza el hilo más atrasado. */
  readonly busca: Meta | null;
  /** Si se apunta quién entra, y se cuentan las relecturas y las llamadas al núcleo. */
  readonly cuenta: boolean;
}

export interface Escritura {
  readonly lugar: string;
  readonly valor: number;
}

export interface Hilo {
  /** La línea que le toca, contando desde 1. Una más que la última si ha acabado. */
  readonly linea: number;
  readonly registros: Registros;
  /** Lo que ha escrito y todavía no ha llegado a la memoria, lo más antiguo primero. */
  readonly bufer: readonly Escritura[];
}

export interface Maquina {
  readonly hilos: readonly Hilo[];
  readonly memoria: Registros;
  /** Quién tiene cada cerrojo de la biblioteca; 0 si está libre. */
  readonly cerrojos: Registros;
  /** Los que ha dormido el sistema, por orden de llegada. */
  readonly dormidos: readonly { readonly hilo: number; readonly en: string }[];
}

export interface Cuentas {
  /** Los hilos que han entrado, en orden. */
  readonly entradas: readonly number[];
  /** Veces que un hilo que giraba ha tenido que traer otra vez la variable, porque otro la ha escrito. */
  readonly relecturas: number;
  /** Veces que un hilo ha entrado en el núcleo para dormirse o para despertar a otro. */
  readonly llamadas: number;
}

export interface Estado extends Configuracion {
  readonly maquina: Maquina;
  readonly cuentas: Cuentas;
}

export type Accion =
  | { readonly tipo: 'avanzar'; readonly hilo: number }
  /** Lo más antiguo del búfer de un hilo llega a la memoria. */
  | { readonly tipo: 'vaciar'; readonly hilo: number }
  /** El lector cambia lo que busca el piloto. */
  | { readonly tipo: 'buscar'; readonly meta: Meta | null };

/** Por qué un hilo no puede dar un paso. */
export type Freno =
  | { readonly tipo: 'terminado' }
  | { readonly tipo: 'girando'; readonly lecturas: readonly Escritura[] }
  | { readonly tipo: 'dormido'; readonly en: string }
  | { readonly tipo: 'cerrojo-ocupado'; readonly cerrojo: string; readonly dueno: number }
  | { readonly tipo: 'bufer-lleno'; readonly quedan: number };

export type Motivo =
  | Freno
  | { readonly tipo: 'no-hay-hilo' }
  | { readonly tipo: 'bufer-vacio' }
  | { readonly tipo: 'ya-se-busca' }
  /** La escena lleva cuentas y no mide distancias. */
  | { readonly tipo: 'no-se-busca' };

/** Lo que un hilo tiene en su búfer para un lugar, y que por ahora solo ve él. */
export interface LecturaPropia {
  readonly hilo: number;
  readonly valor: number;
}

/** Los hilos que daban vueltas con una variable cuando otro la ha escrito. */
export interface Esperando {
  /** Solo la leían, y ahora tienen que traerla otra vez. */
  readonly releen: readonly number[];
  /** La probaban con `exchange`, que escribe en cada vuelta. */
  readonly prueban: readonly number[];
}

export type Suceso =
  | ({
      readonly tipo: 'escribe';
      readonly hilo: number;
      readonly lugar: string;
      readonly valor: number;
      /** Lo que leía ahí este hilo. */
      readonly antes: number;
      /** Lo que sigue habiendo en la memoria, si se ha quedado en el búfer. */
      readonly enElBufer: number | null;
    } & Esperando)
  | {
      readonly tipo: 'lee';
      readonly hilo: number;
      readonly lugar: string;
      readonly valor: number;
      readonly registro: string;
      readonly deSuBufer: boolean;
      readonly sinLlegar: LecturaPropia | null;
    }
  | ({
      readonly tipo: 'sale-del-bucle';
      readonly hilo: number;
      readonly lugar: string;
      readonly valor: number;
      readonly deja: number | null;
      readonly sinLlegar: LecturaPropia | null;
    } & Esperando)
  | ({
      readonly tipo: 'cambia';
      readonly hilo: number;
      readonly lugar: string;
      readonly antes: number;
      readonly despues: number;
      /** Lo que esperaba encontrar un `compare_exchange`; `null` en las demás. */
      readonly esperado: number | null;
      readonly registro: string;
    } & Esperando)
  | { readonly tipo: 'valla'; readonly hilo: number }
  | {
      readonly tipo: 'entra';
      readonly hilo: number;
      readonly con: readonly number[];
      readonly choca: boolean;
    }
  | { readonly tipo: 'sale'; readonly hilo: number }
  | { readonly tipo: 'toma'; readonly hilo: number; readonly cerrojo: string; readonly alDespertar: boolean }
  | { readonly tipo: 'suelta'; readonly hilo: number; readonly cerrojo: string }
  | {
      readonly tipo: 'duerme';
      readonly hilo: number;
      readonly en: string;
      readonly porque: number | null;
      readonly suelta: string | null;
    }
  | {
      readonly tipo: 'no-duerme';
      readonly hilo: number;
      readonly en: string;
      readonly esperado: number;
      readonly hay: number;
    }
  | { readonly tipo: 'avisa'; readonly hilo: number; readonly en: string; readonly a: number | null }
  | ({
      readonly tipo: 'llega';
      readonly hilo: number;
      readonly lugar: string;
      readonly valor: number;
      /** Lo que había en la memoria. */
      readonly antes: number;
      /** Los que siguen leyendo otra cosa en su propio búfer. */
      readonly salvo: readonly LecturaPropia[];
    } & Esperando)
  | { readonly tipo: 'termina'; readonly hilo: number }
  | { readonly tipo: 'atasco'; readonly frenos: readonly { readonly hilo: number; readonly freno: Freno }[] }
  | { readonly tipo: 'busca'; readonly meta: Meta | null }
  | { readonly tipo: 'no-procede'; readonly hilo: number; readonly motivo: Motivo };
