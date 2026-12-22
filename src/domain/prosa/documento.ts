/**
 * Lo que la revisión de estilo sabe de un archivo: los bloques de texto que ve el lector, en orden, y
 * las excepciones declaradas junto a ellos. Quien lee el archivo (MDX, TypeScript, Astro) lo traduce a
 * esto, y las reglas no saben de qué formato salió.
 *
 * Todas las posiciones son del archivo, contadas en unidades UTF-16 desde el principio, como los índices
 * de una cadena de JavaScript. Así cada aviso dice exactamente dónde está.
 */

/**
 * `texto` es prosa. Las demás clases se ven, pero no son prosa: no se revisan y no cuentan como palabras.
 * `direccion` es una URL escrita tal cual.
 */
export type ClaseDePieza = 'texto' | 'codigo' | 'formula' | 'direccion';

/** Un trozo seguido del archivo que se ve igual que está escrito. */
export interface Pieza {
  readonly clase: ClaseDePieza;
  readonly texto: string;
  /** Posición en el archivo del primer carácter. */
  readonly inicio: number;
  readonly negrita?: boolean;
  readonly cursiva?: boolean;
  /** Va dentro de un `<T>` o de un `<Define>`: al tocarlo se abre la ficha de la palabra. */
  readonly enlazada?: boolean;
}

/**
 * - `parrafo`: prosa corrida. Se le aplican todas las reglas.
 * - `titulo`: un titular, o el título de un elemento.
 * - `elemento`: un punto de una lista.
 * - `celda`: una celda de una tabla.
 * - `rotulo`: un texto corto que no forma frases, como un botón, un adelanto o una opción.
 * - `dato`: un texto escrito en un archivo de datos.
 * - `separador`: una línea horizontal. No tiene piezas.
 */
export type ClaseDeBloque = 'parrafo' | 'titulo' | 'elemento' | 'celda' | 'rotulo' | 'dato' | 'separador';

export interface Bloque {
  readonly clase: ClaseDeBloque;
  readonly piezas: readonly Pieza[];
  /** Posición del bloque entero en el archivo, marcas incluidas. */
  readonly inicio: number;
  readonly fin: number;
  /** Nivel de un titular, de 1 a 6. Los títulos de un elemento no tienen nivel. */
  readonly nivel?: number;
  /** Los puntos de una misma lista, o las celdas de una misma tabla, comparten grupo. */
  readonly grupo?: number;
  /**
   * El párrafo va justo antes de algo que no es un párrafo, como un programa, una cita o una lista, y
   * puede acabar en dos puntos, en coma o sin signo: «Lo compila con» y debajo la orden.
   */
  readonly presenta?: boolean;
}

/** Un comentario del archivo que habla con la revisión de estilo: `prosa-permite triada: …`. */
export interface ComentarioDeRevision {
  /** Lo que dice el comentario, sin sus delimitadores. */
  readonly texto: string;
  readonly inicio: number;
  readonly fin: number;
  /** El trozo del archivo al que se refiere: el bloque siguiente, o el que lo contiene. */
  readonly alcance: { readonly inicio: number; readonly fin: number };
}

export interface Documento {
  readonly bloques: readonly Bloque[];
  readonly comentarios: readonly ComentarioDeRevision[];
  /**
   * Nivel del titular que la página ya pone encima del texto: 1 en un capítulo, cuyo título sale del
   * plan, y 0 en un documento que escribe su propio título.
   */
  readonly nivelDePartida: number;
}

export type Gravedad = 'error' | 'aviso';

export interface Hallazgo {
  readonly regla: string;
  readonly gravedad: Gravedad;
  readonly inicio: number;
  readonly fin: number;
  /** Lo que ha visto la regla, tal como lo lee el lector. */
  readonly fragmento: string;
  /** Qué le pasa a este fragmento en concreto. */
  readonly mensaje: string;
}
