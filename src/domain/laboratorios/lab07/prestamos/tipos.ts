/** Los datos de la mesa: un programa, hasta dónde se ha leído y lo que dice de él la comprobación de préstamos. */
import type { Codigo, Mudado, Reglas } from './comprobar.ts';
import type { ErrorDeDeclaracion } from './firmas.ts';
import type { NoSeEntiende } from './lenguaje.ts';

export interface Configuracion {
  readonly codigo: string;
  /** Por omisión, `usos`. */
  readonly reglas?: Reglas;
}

/** Un préstamo dibujado junto al código: las líneas en las que está en vigor. */
export interface Banda {
  readonly id: string;
  /** Lo prestado, como se escribe: `v`, `p.x`, `*r`. */
  readonly sitio: string;
  readonly exclusivo: boolean;
  /** La variable de la que sale. Sin ninguna, sale de un valor sin nombre o de detrás de una referencia. */
  readonly de: string | null;
  /** Las variables que lo llevan. Sin ninguna, lo lleva un temporal. */
  readonly lleva: readonly { readonly id: string; readonly nombre: string }[];
  /** Empieza reservado, y mientras tanto alguien lee lo prestado. Se hace exclusivo al entrar en la función. */
  readonly reservado: boolean;
  /** Dura hasta la llave de quien lo lleva, y no hasta su último uso. */
  readonly hastaLaLlave: boolean;
  readonly desde: number;
  readonly hasta: number;
  /** De menor a mayor. Con ramas, puede haber líneas en medio que no son suyas. */
  readonly lineas: readonly number[];
  /** Tiene que durar más que la función, porque lo pide la firma. */
  readonly paraSiempre: boolean;
}

export interface Fallo {
  readonly id: string;
  readonly codigo: Codigo | ErrorDeDeclaracion['codigo'] | null;
  readonly linea: number;
  /** La línea en la que se descubre: la llave en la que muere lo prestado viene después del préstamo. */
  readonly seVe: number;
  readonly banda: string | null;
  readonly sitio: string | null;
  /** Las líneas que lo provocaron antes, como la del movimiento que dejó vacía la variable. */
  readonly antes: readonly number[];
  /** Dónde cae ese movimiento respecto al uso. Sin él, `null`. */
  readonly mudado: Mudado | null;
}

export interface Variable {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: string;
  readonly cambia: boolean;
  /** Lo que guarda es una referencia, así que lo señalado es de otro. */
  readonly esReferencia: boolean;
  readonly desde: number;
  /** La línea en la que se cierra su bloque. */
  readonly hasta: number;
  /** Cómo está al acabar cada línea desde la suya. */
  readonly tras: readonly EstadoDeVariable[];
}
export type EstadoDeVariable = 'vacía' | 'llena' | 'a medias' | 'movida';

/** De qué línea a qué línea se puede pasar cuando no es la siguiente: ramas, vueltas y salidas. */
export interface Salto {
  readonly de: number;
  readonly a: number;
}

/** Una línea en la que el valor de una variable, o un trozo suyo, se va a otro sitio. */
export interface Mudanza {
  readonly linea: number;
  readonly variable: string;
}

/** Lo que una línea puede hacer porque ya ha acabado el préstamo que lo impedía. */
export interface Permiso {
  readonly linea: number;
  readonly sitio: string;
  readonly como: 'leer' | 'cambiar' | 'mover';
  /** La línea en la que acabó ese préstamo. */
  readonly desde: number;
}

export interface Analisis {
  readonly noSeEntiende: NoSeEntiende | null;
  readonly bandas: readonly Banda[];
  readonly fallos: readonly Fallo[];
  readonly variables: readonly Variable[];
  readonly saltos: readonly Salto[];
  readonly mudanzas: readonly Mudanza[];
  readonly permisos: readonly Permiso[];
}

export interface Estado {
  readonly codigo: string;
  readonly reglas: Reglas;
  /** Cuántas líneas ha leído ya el lector. */
  readonly leidas: number;
  readonly analisis: Analisis;
}

export type Accion =
  | { readonly tipo: 'leer' }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'escribir'; readonly codigo: string }
  | { readonly tipo: 'cambiar-linea'; readonly linea: number; readonly texto: string }
  | { readonly tipo: 'quitar-linea' | 'subir-linea' | 'bajar-linea'; readonly linea: number }
  | { readonly tipo: 'reglas'; readonly reglas: Reglas };

export type Suceso =
  | {
      readonly tipo: 'lee';
      readonly linea: number;
      readonly texto: string;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'nace'; readonly variable: Variable }
  /** `junto`: otro préstamo en vigor de la misma variable, al que este no estorba. */
  | { readonly tipo: 'presta'; readonly banda: Banda; readonly junto: Banda | null }
  | { readonly tipo: 'permite'; readonly permiso: Permiso }
  | { readonly tipo: 'acaba'; readonly banda: Banda }
  | { readonly tipo: 'mueve'; readonly variable: Variable; readonly aMedias: boolean }
  /** `vacias`: las que ya no tenían nada dentro. */
  | {
      readonly tipo: 'muere';
      readonly variables: readonly Variable[];
      readonly vacias: readonly Variable[];
    }
  | { readonly tipo: 'falla'; readonly fallo: Fallo; readonly banda: Banda | null }
  | { readonly tipo: 'termina'; readonly fallos: readonly Fallo[] }
  | { readonly tipo: 'edita'; readonly fallos: readonly Fallo[]; readonly piezas: readonly string[] }
  | { readonly tipo: 'vuelve'; readonly piezas: readonly string[] }
  | {
      readonly tipo: 'no-se-entiende';
      readonly porque: NoSeEntiende;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'no-hay-linea'; readonly linea: number }
  | { readonly tipo: 'en-el-borde'; readonly linea: number; readonly borde: 'primera' | 'última' }
  | { readonly tipo: 'todo-leido' | 'igual' };
