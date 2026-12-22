/** Lo que puede pasar en un paso de cualquiera de las cuatro tablas, y cómo acaba cada operación. */
import type { Grabadora, PasoGrabado } from '../comun/grabadora.ts';
import type { Cabecera, Forma } from './modelo.ts';

/** En qué acaba un tramo de casillas seguidas que se miran una a una. */
export type FinDeSondeo =
  | 'esta'
  /** Una casilla vacía: la clave no puede estar más allá. */
  | 'vacia'
  /** Una clave más cerca de su sitio que la que se busca: en Robin Hood, tampoco puede estar más allá. */
  | 'mas-cerca'
  | 'sigue';

/** Lo que hay en el array de la tabla: las propias claves o el principio de una lista. */
export type Sitios = 'casillas' | 'cubos';

/**
 * Si no encontrar una clave quiere decir que no está. Deja de ser cierto en una tabla que borra vaciando la
 * casilla sin más: la clave puede estar detrás de una casilla que se vació.
 */
export type Fiable = boolean;

export interface ClaveMudada {
  readonly clave: number;
  /** La dirección de su nodo, que no cambia, o `null` si la clave se copia de una casilla a otra. */
  readonly nodo: number | null;
}

export type Hecho =
  | { readonly tipo: 'mira-cubo'; readonly clave: number; readonly cubo: number; readonly nodo: number }
  | {
      readonly tipo: 'mira-nodo';
      readonly clave: number;
      readonly nodo: number;
      readonly suya: number;
      /** El siguiente de la lista, que solo se lee si la clave no es la que se busca. */
      readonly siguiente: number | null;
    }
  | {
      readonly tipo: 'cuelga-nodo';
      readonly clave: number;
      readonly cubo: number;
      readonly nodo: number;
      readonly siguiente: number;
    }
  | {
      readonly tipo: 'descuelga-nodo';
      readonly clave: number;
      readonly cubo: number;
      readonly nodo: number;
      /** El nodo que lo señalaba, o `null` si era el primero del cubo. */
      readonly anterior: number | null;
      readonly siguiente: number;
    }
  | {
      readonly tipo: 'sondea';
      readonly clave: number;
      readonly desde: number;
      readonly hasta: number;
      readonly fin: FinDeSondeo;
      /** Cuántas de las casillas que mira tienen una lápida. */
      readonly lapidas: number;
      /** Si es la primera casilla que se mira, la que le toca a la clave. */
      readonly empieza: boolean;
      readonly fiable: Fiable;
    }
  | {
      readonly tipo: 'ocupa';
      readonly clave: number;
      readonly casilla: number;
      readonly era: 'vacia' | 'lapida';
      readonly etiqueta: number | null;
    }
  /** Una clave se queda la casilla de otra que estaba más cerca de su sitio. */
  | {
      readonly tipo: 'desaloja';
      readonly clave: number;
      readonly casilla: number;
      readonly sale: number;
      readonly lejos: number;
      readonly cerca: number;
    }
  | { readonly tipo: 'corre'; readonly clave: number; readonly de: number; readonly a: number }
  | { readonly tipo: 'se-queda'; readonly clave: number; readonly casilla: number; readonly hueco: number }
  | { readonly tipo: 'cierra-hueco'; readonly casilla: number; readonly vista: number }
  | {
      readonly tipo: 'borra';
      readonly clave: number;
      readonly casilla: number;
      readonly queda: 'vacia' | 'lapida';
      /** Si se sabe que ninguna búsqueda pasa por la casilla para llegar más lejos. */
      readonly nadiePasa: boolean;
    }
  | {
      readonly tipo: 'mira-grupo';
      readonly clave: number;
      readonly etiqueta: number;
      readonly grupo: number;
      readonly coinciden: readonly number[];
      /** Si al grupo le queda alguna casilla vacía. */
      readonly hayVacia: boolean;
      readonly lapidas: number;
      readonly juntos: boolean;
      readonly empieza: boolean;
      readonly fiable: Fiable;
    }
  | {
      readonly tipo: 'mira-casilla';
      readonly clave: number;
      readonly casilla: number;
      readonly suya: number;
      readonly despues: 'esta' | 'otra' | 'otro-grupo' | 'no-esta';
      readonly fiable: Fiable;
    }
  | {
      readonly tipo: 'pide-tabla';
      readonly que: Sitios;
      readonly antes: number;
      readonly capacidad: number;
      readonly bytes: number;
      readonly n: number;
      /** Casillas que no se pueden usar porque tienen una lápida. */
      readonly lapidas: number;
      readonly conControl: boolean;
    }
  | {
      readonly tipo: 'muda';
      readonly que: Sitios;
      readonly desde: number;
      readonly hasta: number;
      readonly claves: readonly ClaveMudada[];
    }
  | { readonly tipo: 'suelta-vieja'; readonly que: Sitios; readonly capacidad: number }
  /** En la tabla recién mudada, la clave que esperaba busca la primera casilla donde se puede quedar. */
  | {
      readonly tipo: 'busca-hueco';
      readonly clave: number;
      readonly casilla: number;
      /** En Robin Hood, la clave que la ocupa y que tendrá que irse. `null` si está libre. */
      readonly ocupadaPor: number | null;
      readonly conControl: boolean;
    };

export type Paso = PasoGrabado<Hecho, Cabecera>;
export type GrabadoraDeTabla = Grabadora<Hecho, Cabecera>;

export type Resultado =
  | { readonly tipo: 'puesta' }
  | { readonly tipo: 'ya-estaba' }
  | { readonly tipo: 'esta' }
  | { readonly tipo: 'no-esta' }
  | { readonly tipo: 'quitada' }
  | { readonly tipo: 'no-estaba' }
  /** No se ha encontrado, y en esta tabla eso no quiere decir que no esté. */
  | { readonly tipo: 'no-aparece' }
  /** Estaba más de una vez y solo se ha quitado una. */
  | { readonly tipo: 'queda-otra' };

/** Una operación sobre una de las tablas: hace su trabajo contra la grabadora y dice cómo ha acabado. */
export interface Manera {
  /** La casilla o el nodo donde está la clave, o `null` si no la encuentra. */
  readonly buscar: (g: GrabadoraDeTabla, forma: Forma, clave: number) => number | null;
  readonly poner: (g: GrabadoraDeTabla, forma: Forma, clave: number) => boolean;
  readonly quitar: (g: GrabadoraDeTabla, forma: Forma, clave: number) => boolean;
}
