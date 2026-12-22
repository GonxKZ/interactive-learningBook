/**
 * Dónde está cada cosa en el texto de un programa de L.
 *
 * Todo se mide sobre el texto normalizado a NFC. Hay tres medidas porque cada una sirve a alguien: la línea
 * y la columna, a quien lee; los bytes de UTF-8, a quien mira el archivo en el disco; las unidades UTF-16, a
 * JavaScript, que corta las cadenas por ahí.
 */

export interface Posicion {
  /** Desde 1. */
  readonly linea: number;
  /** Escalares Unicode desde el principio de la línea, contando desde 1. */
  readonly columna: number;
  /** Bytes de UTF-8 desde el principio del texto. */
  readonly desplazamiento: number;
  /** Unidades UTF-16 desde el principio: `texto.slice(inicio.indice, fin.indice)`. */
  readonly indice: number;
}

/** Desde `inicio`, incluido, hasta `fin`, sin incluir. */
export interface Tramo {
  readonly inicio: Posicion;
  readonly fin: Posicion;
}

export const PRINCIPIO: Posicion = { linea: 1, columna: 1, desplazamiento: 0, indice: 0 };

export const tramoVacio = (en: Posicion): Tramo => ({ inicio: en, fin: en });

export const unirTramos = (desde: Tramo, hasta: Tramo): Tramo => ({ inicio: desde.inicio, fin: hasta.fin });

/** El último carácter de un tramo que acaba en un símbolo, como la `}` de un bloque. Los símbolos ocupan un byte. */
export const ultimoByte = ({ fin }: Tramo): Tramo => ({
  inicio: {
    linea: fin.linea,
    columna: fin.columna - 1,
    desplazamiento: fin.desplazamiento - 1,
    indice: fin.indice - 1,
  },
  fin,
});

export const trozoDe = (texto: string, { inicio, fin }: Tramo): string =>
  texto.slice(inicio.indice, fin.indice);

export const contiene = (fuera: Tramo, dentro: Tramo): boolean =>
  fuera.inicio.indice <= dentro.inicio.indice && dentro.fin.indice <= fuera.fin.indice;

/** Bytes que ocupa un escalar Unicode escrito en UTF-8. */
export function bytesDeEscalar(codigo: number): number {
  if (codigo < 0x80) return 1;
  if (codigo < 0x800) return 2;
  return codigo < 0x1_0000 ? 3 : 4;
}

export function bytesDeTexto(texto: string): number {
  let bytes = 0;
  for (const escalar of texto) bytes += bytesDeEscalar(escalar.codePointAt(0) ?? 0);
  return bytes;
}

export const decirPosicion = ({ linea, columna }: Pick<Posicion, 'linea' | 'columna'>): string =>
  `línea ${linea}, columna ${columna}`;
