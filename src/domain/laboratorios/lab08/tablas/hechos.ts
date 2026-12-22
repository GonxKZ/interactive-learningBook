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
      /** Si es la primera casilla que se mira, la que le toca a la clave. */
      readonly empieza: boolean;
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
    }
  | {
      readonly tipo: 'mira-grupo';
      readonly clave: number;
      readonly etiqueta: number;
      readonly grupo: number;
      readonly coinciden: readonly number[];
      /** Si al grupo le queda alguna casilla vacía. */
      readonly hayVacia: boolean;
      readonly juntos: boolean;
      readonly empieza: boolean;
    }
  | {
      readonly tipo: 'mira-casilla';
      readonly clave: number;
      readonly casilla: number;
      readonly suya: number;
      readonly despues: 'esta' | 'otra' | 'otro-grupo' | 'no-esta';
    }
  | {
      readonly tipo: 'pide-tabla';
      readonly antes: number;
      readonly capacidad: number;
      readonly bytes: number;
      readonly n: number;
    }
  | {
      readonly tipo: 'muda';
      readonly desde: number;
      readonly hasta: number;
      readonly claves: readonly number[];
    }
  | { readonly tipo: 'suelta-vieja'; readonly capacidad: number }
  /** En la tabla recién mudada, la clave que esperaba busca su primera casilla libre. */
  | { readonly tipo: 'busca-hueco'; readonly clave: number; readonly desde: number; readonly hasta: number };

export type Paso = PasoGrabado<Hecho, Cabecera>;
export type GrabadoraDeTabla = Grabadora<Hecho, Cabecera>;

export type Resultado =
  | { readonly tipo: 'puesta' }
  | { readonly tipo: 'ya-estaba' }
  | { readonly tipo: 'esta' }
  | { readonly tipo: 'no-esta' }
  | { readonly tipo: 'quitada' }
  | { readonly tipo: 'no-estaba' };

/** Una operación sobre una de las tablas: hace su trabajo contra la grabadora y dice cómo ha acabado. */
export interface Manera {
  /** La casilla o el nodo donde está la clave, o `null` si no la encuentra. */
  readonly buscar: (g: GrabadoraDeTabla, forma: Forma, clave: number) => number | null;
  readonly poner: (g: GrabadoraDeTabla, forma: Forma, clave: number) => boolean;
  readonly quitar: (g: GrabadoraDeTabla, forma: Forma, clave: number) => boolean;
}
