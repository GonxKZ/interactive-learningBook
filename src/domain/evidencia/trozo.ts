/**
 * Trozos de código copiados tal cual. Sirven para señalar un sitio del código sin dar un número de
 * línea, que cambia en cuanto alguien añade otra por encima: un comentario de una ejecución, una
 * nota de unos rayos X. Un trozo solo señala algo si aparece una vez.
 */
import type { Tramo } from './evidencia.ts';

function lugarDe(codigo: string, indice: number): { readonly linea: number; readonly columna: number } {
  const antes = codigo.slice(0, indice);
  return { linea: antes.split('\n').length, columna: indice - antes.lastIndexOf('\n') };
}

/** Dónde aparece el trozo, contando también las apariciones que se solapan. Uno vacío no señala nada. */
export function buscarTrozo(codigo: string, trozo: string): readonly Tramo[] {
  if (trozo === '') return [];
  const tramos: Tramo[] = [];
  for (let lugar = codigo.indexOf(trozo); lugar !== -1; lugar = codigo.indexOf(trozo, lugar + 1)) {
    const inicio = lugarDe(codigo, lugar);
    const final = lugarDe(codigo, lugar + trozo.length);
    tramos.push({
      linea: inicio.linea,
      columna: inicio.columna,
      lineaFinal: final.linea,
      columnaFinal: final.columna,
    });
  }
  return tramos;
}

/** El texto que ocupa un tramo. */
export function textoDeTramo(codigo: string, tramo: Tramo): string {
  const lineas = codigo.split('\n');
  const partes: string[] = [];
  for (let linea = tramo.linea; linea <= tramo.lineaFinal; linea += 1) {
    const texto = lineas[linea - 1] ?? '';
    const desde = linea === tramo.linea ? tramo.columna - 1 : 0;
    partes.push(linea === tramo.lineaFinal ? texto.slice(desde, tramo.columnaFinal - 1) : texto.slice(desde));
  }
  return partes.join('\n');
}

const enumerar = (numeros: readonly number[]): string =>
  numeros.length === 1
    ? String(numeros[0])
    : `${numeros.slice(0, -1).join(', ')} y ${String(numeros.at(-1))}`;

/** Lo que hay que decirle al autor si el trozo no señala un solo sitio; `null` si lo señala. */
export function describirHallazgo(trozo: string, donde: string, tramos: readonly Tramo[]): string | null {
  if (tramos.length === 1) return null;
  if (tramos.length === 0) return `«${trozo}» no aparece en ${donde}`;
  const lineas = [...new Set(tramos.map((tramo) => tramo.linea))];
  return `«${trozo}» aparece ${String(tramos.length)} veces en ${donde} (línea${lineas.length === 1 ? '' : 's'} ${enumerar(lineas)}): alárgalo hasta que solo aparezca una`;
}
