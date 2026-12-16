/**
 * Posiciones en el texto fuente y errores didácticos del lenguaje L.
 *
 * Las columnas cuentan escalares Unicode desde 1 y el desplazamiento cuenta bytes UTF-8 desde 0,
 * siempre sobre la fuente normalizada a NFC.
 */

export interface Posicion {
  readonly linea: number;
  readonly columna: number;
  readonly desplazamiento: number;
}

export interface Tramo {
  readonly inicio: Posicion;
  readonly fin: Posicion;
}

export type EtapaDeL = 'lexico' | 'sintactico' | 'resolutor' | 'tipos' | 'ejecucion';

export interface ErrorDeL {
  readonly etapa: EtapaDeL;
  readonly codigo: string;
  readonly mensaje: string;
  readonly motivo: string;
  readonly sugerencia: string;
  readonly tramo: Tramo;
}

export const POSICION_CERO: Posicion = { linea: 1, columna: 1, desplazamiento: 0 };
export const TRAMO_CERO: Tramo = { inicio: POSICION_CERO, fin: POSICION_CERO };

export function unirTramos(desde: Tramo, hasta: Tramo): Tramo {
  return { inicio: desde.inicio, fin: hasta.fin };
}

/** Bytes que ocupa un escalar Unicode al codificarse en UTF-8. */
export function bytesUtf8DeEscalar(codigo: number): number {
  if (codigo <= 0x7f) return 1;
  if (codigo <= 0x7ff) return 2;
  if (codigo <= 0xffff) return 3;
  return 4;
}

/** Longitud en bytes UTF-8 de una cadena ya normalizada. */
export function longitudUtf8(texto: string): number {
  let bytes = 0;
  for (let i = 0; i < texto.length;) {
    const codigo = texto.codePointAt(i);
    if (codigo === undefined) break;
    bytes += bytesUtf8DeEscalar(codigo);
    i += codigo > 0xffff ? 2 : 1;
  }
  return bytes;
}

export function formatearPosicion(pos: Posicion): string {
  return `línea ${pos.linea}, columna ${pos.columna}`;
}
