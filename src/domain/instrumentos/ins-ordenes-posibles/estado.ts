/** Una línea de C++ que se evalúa a trozos, y por dónde va. */

export type Edicion = 'cpp14' | 'cpp17';

/** Lo que une las dos llamadas de la línea que monta el lector, y lo que devuelven. */
export const SIGNOS = ['suma', 'argumentos', 'desplaza', 'asigna', 'y', 'coma'] as const;
export type Signo = (typeof SIGNOS)[number];
export const TIPOS = ['numeros', 'clase'] as const;
export type Tipo = (typeof TIPOS)[number];

export type IdExpresion =
  'dos-incrementos' | 'dos-recursos' | 'puntos' | 'casilla' | 'tres-llamadas' | `${Signo}-${Tipo}`;

export interface Configuracion {
  readonly expresion: IdExpresion;
  readonly edicion: Edicion;
}

/** Lo que va quedando de haber evaluado algunos trozos. */
export interface Memoria {
  readonly variables: Readonly<Record<string, number>>;
  /** Lo que ha dado cada evaluación que da un valor, por su nombre. */
  readonly valores: Readonly<Record<string, number>>;
  /** Lo que han escrito en la pantalla las funciones a las que ya se ha llamado. */
  readonly escrito: string;
}

export interface Estado extends Memoria, Configuracion {
  /** Las evaluaciones hechas, en el orden en que se han hecho. */
  readonly hechas: readonly string[];
  /** La que ha lanzado una excepción. Detrás de ella ya no se evalúa nada. */
  readonly lanzada: string | null;
}

export interface Accion {
  readonly tipo: 'evaluar';
  readonly cual: string;
}

export interface Cambio {
  readonly variable: string;
  readonly antes: number;
  readonly despues: number;
}

export type Suceso =
  | {
      readonly tipo: 'evaluada';
      readonly expresion: IdExpresion;
      readonly cual: string;
      readonly valor: number | null;
      readonly cambios: readonly Cambio[];
      /** Lo que ha salido, si con esto se acaba la línea. */
      readonly salida: string | null;
    }
  | {
      /** Todavía no se puede: faltan otras, o hay una pieza empezada. */
      readonly tipo: 'espera';
      readonly expresion: IdExpresion;
      readonly cual: string;
      readonly a: readonly string[];
    }
  | { readonly tipo: 'ya-hecha'; readonly expresion: IdExpresion; readonly cual: string }
  | { readonly tipo: 'acabada' }
  | { readonly tipo: 'no-esta' };
