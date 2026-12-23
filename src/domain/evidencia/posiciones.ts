/** Del sitio que apunta un compilador, contado en bytes, al trozo de código que ve el lector. */
import type { Tramo } from './evidencia.ts';
import { posicionesPorByte } from './origenes.ts';

/** Las líneas, desde 1. Las columnas, en bytes de UTF-8 y desde 0; la última no entra. */
export type SitioEnBytes = readonly [
  linea: number,
  columna: number,
  lineaFinal: number,
  columnaFinal: number,
];

/** `null` si el código no tiene ese sitio, o si no hay nada en él. */
export function tramoEnBytes(codigo: string): (sitio: SitioEnBytes) => Tramo | null {
  const lineas = codigo.split('\n');
  const columnaDe = (linea: number, columna: number): number | null => {
    const texto = lineas[linea - 1];
    const posicion = texto === undefined ? undefined : posicionesPorByte(texto)[columna];
    return posicion === undefined ? null : posicion + 1;
  };
  return ([linea, columna, lineaFinal, columnaFinal]) => {
    const [desde, hasta] = [columnaDe(linea, columna), columnaDe(lineaFinal, columnaFinal)];
    if (desde === null || hasta === null) return null;
    if (lineaFinal < linea || (lineaFinal === linea && hasta <= desde)) return null;
    return { linea, columna: desde, lineaFinal, columnaFinal: hasta };
  };
}
