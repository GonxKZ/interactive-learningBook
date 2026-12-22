import type { Piso, Tabla } from './arbol.ts';

export interface Configuracion {
  /** Lo que irá ocurriendo si nadie interviene. */
  readonly guion: readonly Orden[];
}

/** Lo que puede pedir el lector, y también lo que va en un guion. Las páginas se nombran por su número. */
export type Orden =
  | { readonly tipo: 'poner'; readonly pagina: number }
  /** Muchas a la vez, una cada `salto` páginas. */
  | {
      readonly tipo: 'poner-varias';
      readonly desde: number;
      readonly cuantas: number;
      readonly salto: number;
    }
  | { readonly tipo: 'quitar'; readonly pagina: number };

export type Accion =
  | Orden
  /** El paso siguiente de la página que se está poniendo. */
  | { readonly tipo: 'seguir' }
  /** La primera orden que queda en el guion. */
  | { readonly tipo: 'guion' };

/** Una página que se está poniendo. */
export interface Tarea {
  readonly pagina: number;
  /** La tabla en la que toca mirar. */
  readonly piso: Piso;
  /** Tablas que se han creado por el camino. */
  readonly nuevas: number;
}

export interface Estado {
  /** Las que están puestas, por orden de dirección. */
  readonly paginas: readonly number[];
  /** Las que existen, de la primera a las últimas. */
  readonly tablas: readonly Tabla[];
  readonly tarea: Tarea | null;
  readonly guion: readonly Orden[];
}

/** Por qué no se ha hecho lo que se pedía. En los que hablan de una página, cuál es. */
export type Motivo =
  | {
      readonly motivo: 'direccion' | 'cuantas' | 'separacion' | 'demasiadas' | 'ocupado' | 'nada-pendiente';
    }
  | { readonly motivo: 'ya-esta' | 'no-esta'; readonly pagina: number };

interface Cuenta {
  readonly tablas: number;
  readonly paginas: number;
}

export type Suceso =
  | { readonly tipo: 'empieza'; readonly pagina: number }
  | { readonly tipo: 'baja'; readonly pagina: number; readonly tabla: Tabla }
  | { readonly tipo: 'crea'; readonly pagina: number; readonly tabla: Tabla }
  | ({ readonly tipo: 'puesta'; readonly pagina: number; readonly nuevas: number } & Cuenta)
  | ({
      readonly tipo: 'puestas';
      readonly desde: number;
      readonly cuantas: number;
      readonly salto: number;
      readonly nuevas: number;
    } & Cuenta)
  | ({ readonly tipo: 'quitada'; readonly pagina: number; readonly liberadas: number } & Cuenta)
  | ({ readonly tipo: 'no-procede' } & Motivo);
