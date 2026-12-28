/** Quién tiene cada objeto, quién lo mira y qué memoria queda sin devolver. */

export type IdNodo = 'textura' | 'a' | 'b';

export interface Configuracion {
  /** `una`: una textura grande con sus variables. `ciclo`: dos nodos, y cada uno lleva al otro. */
  readonly montaje: 'una' | 'ciclo';
  /** Con `make_shared`, el bloque y el objeto van en la misma petición. Con `new`, cada uno en la suya. */
  readonly pedida: 'junta' | 'aparte';
  /** En el ciclo, si `b` también es dueño de `a` o solo lo mira. */
  readonly vuelta: 'dueno' | 'observador';
}

export interface Nodo {
  readonly id: IdNodo;
  readonly vive: boolean;
  /** Si su memoria sigue pedida. */
  readonly objeto: boolean;
  readonly bloque: boolean;
}

export interface Puntero {
  readonly id: string;
  readonly nombre: string;
  readonly clase: 'dueno' | 'observador';
  /** El nodo del que es miembro, o `null` si es una variable. */
  readonly en: IdNodo | null;
  readonly lleva: IdNodo | null;
}

export interface Estado extends Configuracion {
  readonly nodos: readonly Nodo[];
  readonly punteros: readonly Puntero[];
  /**
   * Los que se están destruyendo y aún no han acabado, el de fuera el primero. Un destructor suelta lo que lleva dentro, y
   * con eso puede empezar otro antes de que acabe él.
   */
  readonly muriendo: readonly IdNodo[];
  /** Lo que contestó `lock()`, si es lo último que se ha hecho. */
  readonly respuesta: 'sigue' | 'nadie' | null;
  /** Los bytes que se han devuelto, cada vez que se ha devuelto algo. */
  readonly devueltos: readonly number[];
}

/** Los nombres de las variables y los miembros van tal como se escriben en el programa. */
export type Accion =
  /** `q = p;` y `w = p;`, según lo que sea el que recibe. */
  | { readonly tipo: 'copiar'; readonly desde: string; readonly a: string }
  | { readonly tipo: 'soltar'; readonly cual: string }
  /** `q = w.lock();` */
  | { readonly tipo: 'preguntar'; readonly con: string; readonly a: string }
  /** Lo que pasa solo cuando una cuenta llega a cero. */
  | { readonly tipo: 'destruir'; readonly cual: IdNodo }
  | { readonly tipo: 'devolver'; readonly cual: IdNodo };

export interface Cuentas {
  readonly duenos: number;
  readonly observadores: number;
  /** El segundo contador. Entre todos los dueños cuentan como uno. */
  readonly memoria: number;
}

export type Suceso =
  | {
      readonly tipo: 'copiado';
      readonly desde: string;
      readonly a: string;
      readonly nodo: IdNodo;
      readonly clase: Puntero['clase'];
      readonly cuentas: Cuentas;
    }
  | {
      readonly tipo: 'soltado';
      readonly cual: string;
      readonly nodo: IdNodo;
      readonly clase: Puntero['clase'];
      readonly cuentas: Cuentas;
    }
  | {
      readonly tipo: 'contestado';
      readonly con: string;
      readonly a: string;
      readonly nodo: IdNodo;
      readonly hay: boolean;
    }
  | {
      readonly tipo: 'destruido';
      readonly nodo: IdNodo;
      /** El puntero que tenía dentro, aunque estuviera vacío. */
      readonly dentro: string | null;
      /** Lo que llevaba ese puntero, que se suelta con él. */
      readonly suelta: {
        readonly nombre: string;
        readonly clase: Puntero['clase'];
        readonly nodo: IdNodo;
      } | null;
      /** Si ha acabado ya, y solo queda su bloque para quien lo mire. */
      readonly acabado: boolean;
      /** Los bytes que se devuelven a la vez, si el objeto se pidió aparte. */
      readonly devuelve: number | null;
      /** Los que siguen pedidos después, y cuántos miran. */
      readonly esperan: number;
      readonly observadores: number;
    }
  | {
      readonly tipo: 'devuelto';
      readonly nodo: IdNodo;
      readonly bytes: number;
      /** Si era solo el bloque, porque el objeto se había devuelto antes. */
      readonly soloElBloque: boolean;
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };
