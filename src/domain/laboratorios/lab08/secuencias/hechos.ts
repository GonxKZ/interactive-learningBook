/** Lo que ocurre en cada paso del vector y de la lista, con los datos que hacen falta para contarlo. */
import type { PasoGrabado } from '../comun/grabadora.ts';
import type { Cabecera, Puntero, SuerteDelPuntero } from './modelo.ts';

/** Casillas seguidas de un bloque, con las dos incluidas. */
export interface Casillas {
  readonly bloque: number;
  readonly desde: number;
  readonly hasta: number;
}

/** Lo que le pasa a un puntero guardado cuando algo se mueve. */
export interface CambioDelPuntero {
  readonly antes: Puntero;
  readonly ahora: SuerteDelPuntero;
}

type DelVector =
  /** Cabe: lo pone en la primera casilla libre. */
  | {
      readonly tipo: 'pone';
      readonly bloque: number;
      readonly casilla: number;
      readonly valor: number;
      readonly quedan: number;
    }
  /** Pone de una vez los que caben. */
  | { readonly tipo: 'pone-seguidos'; readonly casillas: Casillas; readonly quedan: number }
  /** No cabe: pide un bloque mayor. */
  | {
      readonly tipo: 'pide-bloque';
      readonly n: number;
      readonly bloque: number;
      readonly capacidad: number;
      /** Si cae donde ya hubo un bloque suyo. */
      readonly reutiliza: boolean;
    }
  /** Escribe el número nuevo en su sitio, antes de mudar a los demás. */
  | {
      readonly tipo: 'estrena';
      readonly bloque: number;
      readonly casilla: number;
      readonly valor: number;
    }
  | { readonly tipo: 'muda'; readonly de: Casillas; readonly a: Casillas }
  /** Devuelve el bloque viejo y apunta el nuevo. */
  | {
      readonly tipo: 'cambia-de-bloque';
      /** `NADA` si no tenía ninguno. */
      readonly viejo: number;
      readonly nuevo: number;
      readonly puntero: CambioDelPuntero | null;
    }
  /** Una mudanza entera, cuando se añaden muchos. */
  | {
      readonly tipo: 'se-muda';
      readonly copias: number;
      readonly viejo: number;
      readonly nuevo: number;
      readonly capacidad: number;
      readonly valor: number;
      readonly reutiliza: boolean;
      readonly puntero: CambioDelPuntero | null;
    }
  /** El último pasa a la primera casilla libre, y así ya se puede correr a los demás. */
  | {
      readonly tipo: 'alarga';
      readonly bloque: number;
      readonly casilla: number;
      readonly valor: number;
    }
  | {
      readonly tipo: 'corre';
      readonly casillas: Casillas;
      readonly hacia: 'atras' | 'delante';
      readonly puntero: CambioDelPuntero | null;
    }
  | {
      readonly tipo: 'mete';
      readonly bloque: number;
      readonly casilla: number;
      readonly valor: number;
      readonly puntero: CambioDelPuntero | null;
    }
  | {
      readonly tipo: 'acorta';
      readonly bloque: number;
      readonly n: number;
      readonly capacidad: number;
      readonly puntero: CambioDelPuntero | null;
    }
  | {
      readonly tipo: 'suma-casillas';
      readonly casillas: Casillas;
      readonly suman: number;
      readonly lleva: number;
      readonly cambiaLaSuma: boolean;
    }
  | { readonly tipo: 'suma-nada'; readonly cambiaLaSuma: boolean };

type DeLaLista =
  | { readonly tipo: 'crea-nodo'; readonly nodo: number; readonly valor: number }
  /** Pone el nodo nuevo entre otros dos. El hueco puede ser la propia lista, `OBJETO`. */
  | {
      readonly tipo: 'engancha';
      readonly nodo: number;
      readonly valor: number;
      readonly anterior: number;
      readonly siguiente: number;
      readonly cuantos: number;
    }
  | { readonly tipo: 'crea-seguidos'; readonly nodos: readonly number[]; readonly cuantos: number }
  /** Va de nodo en nodo sin mirar los números. */
  | {
      readonly tipo: 'anda';
      readonly nodos: readonly number[];
      /** La posición del último. */
      readonly posicion: number;
      readonly falta: number;
    }
  | {
      readonly tipo: 'suma-nodos';
      readonly nodos: readonly number[];
      /** La posición del primero. */
      readonly posicion: number;
      readonly suman: number;
      readonly lleva: number;
      readonly cambiaLaSuma: boolean;
      /** Si cambia el nodo por el que va. Con un solo paso empieza y acaba sin ir a ninguno. */
      readonly seMueve: boolean;
      readonly acaba: boolean;
    }
  | {
      readonly tipo: 'desengancha';
      readonly nodo: number;
      readonly valor: number;
      readonly anterior: number;
      readonly siguiente: number;
      readonly cuantos: number;
      readonly puntero: CambioDelPuntero | null;
    };

type DelPuntero =
  | {
      readonly tipo: 'apunta';
      readonly direccion: number;
      readonly posicion: number;
      readonly valor: number;
      /** Si el puntero ya decía justo eso. */
      readonly yaEstaba: boolean;
    }
  | {
      readonly tipo: 'rehace-puntero';
      readonly direccion: number;
      readonly posicion: number;
      readonly valor: number;
    }
  | {
      readonly tipo: 'sigue';
      readonly puntero: Puntero;
      readonly lee: number;
      /** La posición del número que hay allí, o `null` si ya no es de ninguno. */
      readonly posicion: number | null;
    };

export type Hecho = DelVector | DeLaLista | DelPuntero;
export type Paso = PasoGrabado<Hecho, Cabecera>;

export type Resultado =
  /** `copias` son los números que el vector ha tenido que pasar a otro bloque. */
  | { readonly tipo: 'anadido'; readonly n: number; readonly copias: number; readonly mudanzas: number }
  /** `movidos` cuenta los que han cambiado de casilla; `pasados`, los nodos por los que ha habido que pasar. */
  | { readonly tipo: 'metido'; readonly n: number; readonly movidos: number; readonly pasados: number }
  | { readonly tipo: 'quitado'; readonly valor: number; readonly movidos: number; readonly pasados: number }
  | { readonly tipo: 'suma'; readonly valor: number }
  | { readonly tipo: 'apuntado'; readonly valor: number }
  | { readonly tipo: 'leido'; readonly valor: number; readonly apuntado: number };
