/**
 * El terreno se escribe en renglones de 64 bytes, como una página. A lo ancho se cuenta en palabras de ocho bytes y a
 * lo alto, en renglones.
 */
import type { Cabo, Hoja } from '../comun/hilo.ts';

export const PALABRA = 8;
export const POR_RENGLON = 8;
/** A la izquierda, lo que ocupa la dirección de cada renglón. A la derecha, por donde sube y baja el hilo. */
export const MARGEN = 0.75;
const ORILLA = 0.44;
export const ANCHO = MARGEN + POR_RENGLON + ORILLA;
/** La parte de cada renglón que queda en blanco. Va encima de las casillas. */
export const BLANCO = 0.22;

export const HOJA: Hoja = {
  blanco: BLANCO,
  orillas: {
    izquierda: [],
    derecha: [0.25, 0.5, 0.75].map((parte) => MARGEN + POR_RENGLON + ORILLA * parte),
  },
  esquina: [0.15, 0.09],
};

/** Un trozo de renglón, contado en palabras desde su principio. */
export interface Trozo {
  readonly fila: number;
  readonly desde: number;
  readonly palabras: number;
}

/** Los trozos de renglón que ocupa algo que empieza en una palabra y mide unas cuantas. Si no mide nada, ninguno. */
export function trozosDe(empieza: number, palabras: number): readonly Trozo[] {
  if (palabras <= 0) return [];
  const primera = Math.floor(empieza / POR_RENGLON);
  const acaba = empieza + palabras;
  return Array.from({ length: Math.ceil(acaba / POR_RENGLON) - primera }, (_, lugar) => {
    const fila = primera + lugar;
    const desde = Math.max(0, empieza - fila * POR_RENGLON);
    return { fila, desde, palabras: Math.min(POR_RENGLON, acaba - fila * POR_RENGLON) - desde };
  });
}

const NINGUNO: Trozo = { fila: 0, desde: 0, palabras: 0 };

/**
 * La caja de algo que pasa de renglón es su trozo más largo, que es donde se escribe, y los demás cuelgan de ella. Si hay
 * varios iguales, el primero.
 */
export const cajaDe = (trozos: readonly Trozo[]): Trozo =>
  trozos.reduce((mayor, trozo) => (trozo.palabras > mayor.palabras ? trozo : mayor), NINGUNO);

/** El centro de una casilla de un bloque, contando desde la de su etiqueta. */
export function caboDe(en: number, casilla = 0): Cabo {
  const palabra = en / PALABRA + casilla;
  return { fila: Math.floor(palabra / POR_RENGLON), x: MARGEN + (palabra % POR_RENGLON) + 0.5 };
}
