/** Lo que ocurre en cada paso de las tres estructuras, con los datos que hacen falta para contarlo. */
import type { PasoGrabado } from '../comun/grabadora.ts';
import type { Cabecera, Color, Forma, GrabadoraDeArbol, Lado } from './modelo.ts';

/** Un nodo del árbol rojinegro, con su clave para poder nombrarlo. */
export interface Nombrado {
  readonly nodo: number;
  readonly clave: number;
}

/** Qué se consigue con un giro: acabar o preparar el paso siguiente. */
export type Proposito = 'acaba' | 'poner-en-fila' | 'hermano-negro' | 'sobrino-fuera';

type DelRojinegro =
  | {
      readonly tipo: 'baja';
      readonly clave: number;
      readonly en: Nombrado;
      readonly lado: Lado;
      /** Adónde lleva, o `NADA` si por ahí no hay nadie. */
      readonly hijo: number;
    }
  | {
      readonly tipo: 'cuelga';
      readonly nuevo: Nombrado;
      /** `null` si es el primero. */
      readonly padre: Nombrado | null;
      readonly lado: Lado;
    }
  /** El padre del recién llegado es negro: el árbol ya cumple las reglas. */
  | { readonly tipo: 'padre-negro'; readonly hijo: Nombrado; readonly padre: Nombrado }
  /** El padre y el tío son rojos: se pintan de negro y el abuelo, de rojo. */
  | {
      readonly tipo: 'repinta';
      readonly hijo: Nombrado;
      readonly padre: Nombrado;
      readonly tio: Nombrado;
      readonly abuelo: Nombrado;
    }
  | {
      readonly tipo: 'gira';
      readonly baja: Nombrado;
      readonly sube: Nombrado;
      /** Hacia dónde baja el que baja. */
      readonly lado: Lado;
      /** Cómo quedan pintados. */
      readonly colorBaja: Color;
      readonly colorSube: Color;
      /** La hija de la que sube que quedaría entre las dos y pasa a colgar de la que baja, si hay alguna. */
      readonly cambiaDeMadre: Nombrado | null;
      /** Al acabar de quitar: la sobrina de fuera, que se pinta de negro en el mismo paso. */
      readonly sobrina: Nombrado | null;
      readonly para: Proposito;
    }
  | { readonly tipo: 'raiz-negra'; readonly raiz: Nombrado; readonly sola: boolean }
  | { readonly tipo: 'busca-sucesor'; readonly sale: Nombrado; readonly sucesor: Nombrado }
  | {
      readonly tipo: 'descuelga';
      readonly sale: Nombrado;
      /** El que ocupa su sitio, si hay alguno. */
      readonly sustituto: Nombrado | null;
      /** Si es su sucesor, que se ha movido entero, y no uno de sus hijos. */
      readonly conSucesor: boolean;
      /** La hija del sucesor, si se queda en el sitio que él deja. */
      readonly seQueda: Nombrado | null;
      /** Si con él se ha ido un nodo negro y a un camino le falta uno. */
      readonly faltaUno: boolean;
      /** Si era la última clave. */
      readonly vacio: boolean;
    }
  /** Al quitar: el hermano no tiene hijos rojos, se pinta de rojo y el problema sube al padre. */
  | { readonly tipo: 'sube-la-falta'; readonly hermano: Nombrado; readonly padre: Nombrado }
  | {
      readonly tipo: 'tapa-la-falta';
      readonly en: Nombrado;
      readonly porque: 'era-rojo' | 'es-la-raiz';
    }
  | { readonly tipo: 'primer-nodo'; readonly en: Nombrado };

type DelB =
  | {
      readonly tipo: 'mira-nodo';
      readonly clave: number;
      readonly nodo: number;
      /** Las claves que lee, de la primera a la que hace parar. */
      readonly miradas: readonly number[];
      readonly hoja: boolean;
      readonly esta: boolean;
      /** El hijo por el que sigue, o `NADA`. */
      readonly hijo: number;
    }
  | {
      readonly tipo: 'parte';
      readonly nodo: number;
      readonly nuevo: number;
      readonly padre: number;
      /** La clave de en medio, que sube al padre. */
      readonly sube: number;
      readonly pasan: readonly number[];
    }
  | { readonly tipo: 'raiz-nueva'; readonly nodo: number; readonly debajo: number }
  | {
      readonly tipo: 'mete';
      readonly clave: number;
      readonly nodo: number;
      readonly orden: number;
      readonly corren: number;
      readonly primera: boolean;
    }
  | {
      readonly tipo: 'saca';
      readonly clave: number;
      readonly nodo: number;
      readonly corren: number;
      readonly quedan: number;
      /** Si le quedan menos de las debidas y hay que arreglarlo. */
      readonly corto: boolean;
    }
  /** La clave está en un nodo de dentro: se cambia por la anterior, que está en una hoja, y se quita esa. */
  | {
      readonly tipo: 'cambia-por';
      readonly clave: number;
      readonly nodo: number;
      readonly otra: number;
      readonly hoja: number;
    }
  | {
      readonly tipo: 'presta';
      readonly de: number;
      readonly a: number;
      readonly padre: number;
      /** La que baja del padre y la que sube a su sitio. */
      readonly baja: number;
      readonly sube: number;
      readonly conHijo: boolean;
    }
  | {
      readonly tipo: 'funde';
      readonly nodo: number;
      readonly con: number;
      readonly padre: number;
      readonly baja: number;
    }
  | { readonly tipo: 'raiz-vacia'; readonly nodo: number; readonly nueva: number };

type DelOrdenado =
  | {
      readonly tipo: 'mira-medio';
      readonly clave: number;
      readonly orden: number;
      readonly suya: number;
      /** Las casillas entre las que sigue buscando, sin incluir la última. */
      readonly desde: number;
      readonly hasta: number;
    }
  | {
      readonly tipo: 'crece';
      /** El array de antes, o `NADA` si es la primera vez. */
      readonly viejo: number;
      readonly nuevo: number;
      readonly capacidad: number;
      readonly n: number;
    }
  | {
      readonly tipo: 'corre';
      readonly clave: number;
      readonly orden: number;
      readonly cuantas: number;
      readonly hacia: 'atras' | 'adelante';
    };

export type Hecho =
  | DelRojinegro
  | DelB
  | DelOrdenado
  /** La última comparación: si la primera clave que no es menor es la que se busca. */
  | {
      readonly tipo: 'confirma';
      readonly clave: number;
      /** Dónde está, o `null` si todas son menores. */
      readonly candidato: {
        readonly en: 'nodo' | 'casilla';
        readonly lugar: number;
        readonly clave: number;
      } | null;
      readonly n: number;
    }
  | {
      readonly tipo: 'recorre';
      /** Un nodo o la primera casilla. */
      readonly lugar: number;
      readonly claves: readonly number[];
      /** De dónde viene: bajando, subiendo o seguido en memoria. */
      readonly viene: 'baja' | 'sube' | 'seguido';
    }
  | { readonly tipo: 'fin-del-recorrido'; readonly cuantas: number };

export type Paso = PasoGrabado<Hecho, Cabecera>;

export type Resultado =
  | { readonly tipo: 'esta' | 'no-esta' | 'puesta' | 'ya-estaba' | 'quitada' | 'no-estaba' }
  | { readonly tipo: 'recorrido'; readonly claves: readonly number[] };

/** Cómo hace las operaciones cada estructura. */
export interface Manera {
  /** La dirección donde está la clave, o `null`. */
  readonly buscar: (g: GrabadoraDeArbol<Hecho>, forma: Forma, clave: number) => number | null;
  /** Falso si ya estaba. */
  readonly poner: (g: GrabadoraDeArbol<Hecho>, forma: Forma, clave: number) => boolean;
  /** Falso si no estaba. */
  readonly quitar: (g: GrabadoraDeArbol<Hecho>, forma: Forma, clave: number) => boolean;
  readonly recorrer: (g: GrabadoraDeArbol<Hecho>, forma: Forma) => readonly number[];
}
