/** El estado de la mesa `texto`: un texto, sus bytes y un programa corto que pasa de lo uno a lo otro. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Codificacion, Leido, Lector, Lectura } from './codigos.ts';

/** Con más, la tira no se podría dibujar ni seguir con la vista. */
export const LARGO_MAXIMO = 32;

export type Forma = 'NFC' | 'NFD';

/** Qué se hace con los bytes que no son una letra. */
export type AlFallar =
  /** Poner un U+FFFD y seguir, como un navegador. */
  | 'sustituir'
  /** Pararse con un error, como Python si no se le dice otra cosa. */
  | 'parar'
  /** No darse cuenta. */
  | 'sin-mirar';

/** Las líneas están escritas en Python, que separa el texto (`str`) de los bytes (`bytes`). */
export type Linea =
  /** `b = t.encode('utf-8')` */
  | { readonly clase: 'escribe'; readonly codificacion: Codificacion }
  /** `t = b.decode('utf-8')` */
  | { readonly clase: 'lee'; readonly codificacion: Codificacion; readonly alFallar: AlFallar }
  /** `b = b[2:]` */
  | { readonly clase: 'corta'; readonly desde: number }
  /** `t = unicodedata.normalize('NFC', t)` */
  | { readonly clase: 'normaliza'; readonly forma: Forma };

/** Con qué empieza el programa: un texto o unos bytes. */
export type Entrada =
  | { readonly clase: 'texto'; readonly texto: string }
  | { readonly clase: 'bytes'; readonly bytes: readonly number[] };

export interface ConfiguracionDeTexto {
  readonly entrada: Entrada;
  readonly lineas: readonly Linea[];
}

/** Por qué se ha parado el programa. */
export type Parada =
  | {
      readonly clase: 'no-se-puede-escribir';
      readonly punto: number;
      readonly codificacion: Codificacion;
      /** Los bytes que llevaba escritos, que no llegan a `b`. */
      readonly perdidos: number;
      /** Si `b` ya tenía algo antes de esa línea. */
      readonly habia: boolean;
    }
  | { readonly clase: 'no-se-puede-leer'; readonly leido: Leido };

export interface EstadoDeTexto extends ConfiguracionDeTexto {
  readonly linea: number;
  /** Puntos escritos o bytes mirados en la línea que toca. */
  readonly hechos: number;
  /** `t`, como puntos de código. */
  readonly texto: readonly number[];
  /** `b`, y con qué codificación se escribió, si lo ha escrito el programa. */
  readonly bytes: readonly number[];
  readonly escritoEn: Codificacion | null;
  /**
   * Dónde empiezan en `b` los bytes de cada punto que se ha escrito. `null` si se ha cortado por en medio o si se
   * ha cambiado algún bit a mano.
   */
  readonly cortes: readonly (number | null)[];
  /** Quien está leyendo `b`: lo que recuerda, lo que ya ha sacado y cómo lee. */
  readonly lector: Lector;
  readonly leidos: readonly Leido[];
  readonly leyendo: Extract<Linea, { clase: 'lee' }> | null;
  /** Lo que había en `b` antes de la línea que lo está escribiendo: a eso se vuelve si la línea falla. */
  readonly previo: Previo | null;
  readonly parada: Parada | null;
}

/** Lo que se sabe de `b`: sus bytes, de dónde salieron y quién los ha leído. */
export type Previo = Pick<EstadoDeTexto, 'bytes' | 'escritoEn' | 'cortes' | 'lector' | 'leidos' | 'leyendo'>;

export type AccionDeTexto =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'terminar-linea' }
  | { readonly tipo: 'reiniciar' }
  /** Empezar con otro texto. */
  | { readonly tipo: 'escribir'; readonly texto: string }
  /** Empezar con estos bytes, en hexadecimal: `c3 b1`. */
  | { readonly tipo: 'poner-bytes'; readonly texto: string }
  | { readonly tipo: 'cambiar-codificacion'; readonly linea: number; readonly codificacion: Codificacion }
  | { readonly tipo: 'cambiar-fallo'; readonly linea: number; readonly alFallar: AlFallar }
  | { readonly tipo: 'cortar'; readonly linea: number; readonly desde: number }
  | { readonly tipo: 'alternar-bit'; readonly byte: number; readonly bit: number };

type LineaDe<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

type Hecho =
  | {
      readonly tipo: 'punto-escrito';
      readonly punto: number;
      readonly codificacion: Codificacion;
      readonly bytes: readonly number[];
      readonly en: number;
    }
  | { readonly tipo: 'escrito'; readonly cuantos: number; readonly codificacion: Codificacion }
  | {
      readonly tipo: 'byte-leido';
      readonly linea: LineaDe<'lee'>;
      readonly bytes: readonly number[];
      readonly en: number;
      readonly antes: Lector;
      readonly lector: Lector;
      readonly sale: Leido | null;
      readonly repite: boolean;
    }
  | { readonly tipo: 'se-acaban'; readonly linea: LineaDe<'lee'>; readonly sale: Leido }
  | { readonly tipo: 'leido'; readonly texto: readonly number[]; readonly fallos: number }
  | { readonly tipo: 'parado'; readonly parada: Parada }
  | { readonly tipo: 'cortado'; readonly desde: number; readonly quedan: number }
  | {
      readonly tipo: 'normalizado';
      readonly forma: Forma;
      readonly antes: readonly number[];
      readonly despues: readonly number[];
    }
  | { readonly tipo: 'entrada-cambiada'; readonly entrada: Entrada }
  | { readonly tipo: 'linea-cambiada'; readonly linea: Linea }
  | { readonly tipo: 'bit-cambiado'; readonly byte: number; readonly bit: number; readonly valor: number }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

export type HechoDeTexto = Hecho;
export type SucesoDeTexto = Hecho & { readonly piezas?: readonly IdPieza[] };

/** Cómo lee una línea: con las reglas o sin mirarlas. */
export const lecturaDe = ({ alFallar }: LineaDe<'lee'>): Lectura =>
  alFallar === 'sin-mirar' ? 'sin-mirar' : 'comprobando';
