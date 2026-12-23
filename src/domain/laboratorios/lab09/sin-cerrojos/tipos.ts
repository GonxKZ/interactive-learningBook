/** Lo que la mesa `sin-cerrojos` recuerda, lo que se le puede pedir y lo que cuenta. */
import type { IdPieza } from '../../../compartido/identificadores.ts';

export type Estructura = 'pila' | 'cola' | 'publicado';

/** Qué se hace con un nodo que ya nadie alcanza desde la estructura. */
export type Recuperacion =
  /** No se libera nunca. */
  | 'nunca'
  /** Se libera en el acto. */
  | 'inmediata'
  /** Se libera en el acto, y cada puntero compartido lleva al lado un número que crece. */
  | 'contador'
  /** Espera a que ningún hilo lo tenga anotado en un puntero de peligro. */
  | 'peligro'
  /** Espera a que la época haya avanzado dos veces. */
  | 'epocas'
  /** Espera a que salgan los lectores que ya estaban dentro. */
  | 'rcu';

export type Operacion =
  | { readonly tipo: 'meter'; readonly valor: number }
  | { readonly tipo: 'sacar' }
  | { readonly tipo: 'leer' }
  | { readonly tipo: 'publicar'; readonly valor: number };

/** Hasta dónde deja avanzar el piloto a un hilo antes de pasar al siguiente. */
export interface Turno {
  readonly hilo: number;
  /** Operaciones que tiene que haber acabado. */
  readonly acabadas: number;
  /** Con las anteriores acabadas, el paso ante el que se para en la siguiente. */
  readonly ante?: NombreDePaso;
}

export interface Configuracion {
  readonly estructura: Estructura;
  readonly recuperacion: Recuperacion;
  /** Lo que hace cada hilo, en orden. El primero es el hilo 1. */
  readonly hilos: readonly (readonly Operacion[])[];
  /** Lo que hay al empezar, desde lo que se sacaría primero. */
  readonly inicial: readonly number[];
  /** En qué orden avanzan los hilos si nadie toca nada. Después, el primero que pueda. */
  readonly turnos: readonly Turno[];
  /** Un hilo al que el piloto, después de sus turnos, no despierta hasta que han acabado los demás. */
  readonly dormido?: number;
  /** Al meter en la pila se escribe la cabeza sin mirar si ha cambiado. */
  readonly sinMirar?: true;
}

/** Los pasos de una operación. */
export type NombreDePaso =
  | 'entrar'
  | 'crear'
  | 'leer-cabeza'
  | 'leer-final'
  | 'anotar'
  | 'comprobar'
  | 'seguir'
  | 'anotar-siguiente'
  | 'comprobar-siguiente'
  | 'enlazar'
  | 'ayudar'
  | 'mover-final'
  | 'leer-valor'
  | 'cambiar'
  | 'retirar'
  | 'salir';

/** Una dirección de memoria con nombre: `A`, `B`… */
export type Direccion = string;

export interface Puntero {
  readonly a: Direccion | null;
  /** Solo cambia con `contador`. */
  readonly cuenta: number;
  /** En lo que guarda un hilo, qué nodo había en esa dirección al leerla. El programa no lo ve; la mesa sí. */
  readonly vida: number;
}

export type EstadoDeNodo = 'en-uso' | 'retirado' | 'libre';

export interface Nodo {
  readonly direccion: Direccion;
  readonly estado: EstadoDeNodo;
  /** Veces que se ha pedido esta dirección, contando la primera. */
  readonly vida: number;
  readonly valor: number;
  readonly siguiente: Puntero;
}

export type NombreDeRegistro = 'nuevo' | 'viejo' | 'final' | 'siguiente';

export interface Hilo {
  /** Operaciones acabadas. */
  readonly acabadas: number;
  /** El paso que le toca en la operación en curso; `null` si no ha empezado la siguiente. */
  readonly paso: NombreDePaso | null;
  readonly registros: Readonly<Partial<Record<NombreDeRegistro, Puntero>>>;
  /** Lo que ha leído y va a devolver. */
  readonly valor: number | null;
  /** Sus punteros de peligro: el primero y, en la cola, el segundo. */
  readonly peligros: readonly Direccion[];
  /** Dentro de una región protegida, la época que anotó al entrar. */
  readonly dentro: number | null;
  /** Las direcciones que ha liberado, para usarlas otra vez: la última, la primera. */
  readonly cajon: readonly Direccion[];
  /** Una por operación empezada. La última puede no haber acabado. */
  readonly historia: readonly Anotada[];
}

export interface Retirado {
  readonly direccion: Direccion;
  readonly hilo: number;
  /** La época en que se retiró. */
  readonly epoca: number;
  /** Con `rcu`, los que estaban dentro entonces y todavía no han salido. */
  readonly lectores: readonly number[];
}

export interface Anotada {
  /** Lo que devolvió: `null` si estaba vacía; `undefined` si no ha acabado. */
  readonly resultado: number | null | undefined;
  /** Cuántas operaciones de cada hilo habían acabado cuando empezó esta. */
  readonly despuesDe: readonly number[];
}

/** Un hilo ha seguido un puntero a memoria liberada. Desde ahí, C++ no promete nada. */
export interface Rotura {
  readonly hilo: number;
  readonly direccion: Direccion;
}

export interface Estado extends Configuracion {
  readonly nodos: readonly Nodo[];
  readonly cabeza: Puntero;
  /** El otro extremo de la cola. */
  readonly final: Puntero;
  readonly epoca: number;
  readonly marcha: readonly Hilo[];
  readonly retirados: readonly Retirado[];
  readonly rotura: Rotura | null;
}

export type Accion =
  | { readonly tipo: 'avanzar'; readonly hilo: number }
  /** Libera los retirados que ya no espera nadie y, con épocas, intenta pasar a la siguiente. */
  | { readonly tipo: 'recoger' };

/** `publicado` es la cabeza de la estructura que solo tiene un nodo. */
export type Compartido = 'cabeza' | 'final' | 'siguiente' | 'publicado';

/** Lo que encuentra quien llega a un nodo con un puntero viejo: ya está liberado, o en su sitio hay otro. */
export type Sorpresa = 'liberado' | 'es-otro';

type Hecho =
  | {
      readonly tipo: 'crea';
      readonly hilo: number;
      readonly direccion: Direccion;
      readonly valor: number;
      readonly vida: number;
    }
  | {
      readonly tipo: 'lee-puntero';
      readonly hilo: number;
      readonly donde: Compartido;
      /** El nodo en el que está ese `siguiente`. */
      readonly de: Direccion | null;
      readonly ve: Puntero;
      readonly registro: NombreDeRegistro;
      readonly sorpresa: Sorpresa | null;
    }
  | {
      readonly tipo: 'lee-valor';
      readonly hilo: number;
      readonly direccion: Direccion;
      readonly valor: number;
      readonly sorpresa: Sorpresa | null;
    }
  | {
      readonly tipo: 'cas';
      readonly hilo: number;
      readonly donde: Compartido;
      readonly de: Direccion | null;
      readonly esperado: Puntero;
      readonly encontrado: Puntero;
      readonly nuevo: Puntero;
      readonly acierta: boolean;
      /**
       * Acierta porque la dirección es la misma, pero lo que va detrás de ese nodo ya no es lo que el hilo cree.
       * Aquí está lo que va de verdad.
       */
      readonly iba: Puntero | null;
      readonly para: 'meter' | 'sacar' | 'enlazar' | 'ayudar' | 'mover-final';
    }
  | {
      readonly tipo: 'escribe-sin-mirar';
      readonly hilo: number;
      readonly nuevo: Puntero;
      readonly habia: Puntero;
      /** Lo que había ya no se alcanza desde la cabeza. */
      readonly sePierde: boolean;
    }
  | { readonly tipo: 'cambia'; readonly hilo: number; readonly nuevo: Puntero; readonly habia: Puntero }
  /** `null` si no hay un segundo nodo que anotar. */
  | { readonly tipo: 'anota'; readonly hilo: number; readonly direccion: Direccion | null }
  | {
      readonly tipo: 'comprueba';
      readonly hilo: number;
      readonly donde: Compartido;
      readonly esperado: Puntero;
      readonly encontrado: Puntero;
      readonly sigue: boolean;
    }
  /** Con `rcu` no se anota ninguna época. */
  | { readonly tipo: 'entra'; readonly hilo: number; readonly epoca: number | null }
  | { readonly tipo: 'sale'; readonly hilo: number }
  | {
      readonly tipo: 'retira';
      readonly hilo: number;
      readonly direccion: Direccion;
      /** Se va a liberar más tarde. */
      readonly seLiberara: boolean;
    }
  | {
      readonly tipo: 'libera';
      readonly hilo: number;
      readonly direccion: Direccion;
      /** Los que tienen todavía un puntero a él. */
      readonly miran: readonly number[];
    }
  | { readonly tipo: 'avanza-la-epoca'; readonly epoca: number }
  | { readonly tipo: 'devuelve'; readonly hilo: number; readonly resultado: number | null }
  | { readonly tipo: 'acaba'; readonly hilo: number }
  | { readonly tipo: 'lee-liberado'; readonly hilo: number; readonly direccion: Direccion }
  | { readonly tipo: 'no-procede'; readonly hilo: number; readonly motivo: Motivo };

/** `ademas`: las piezas que el paso cambia sin que ningún suceso hable de ellas. */
export type Suceso = Hecho & { readonly ademas?: readonly IdPieza[] };

export type Motivo =
  | { readonly tipo: 'no-hay-hilo' }
  | { readonly tipo: 'terminado' }
  | { readonly tipo: 'roto'; readonly rotura: Rotura }
  | { readonly tipo: 'nada-que-recoger'; readonly esperan: readonly number[] };
