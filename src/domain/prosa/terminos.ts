/**
 * Los nombres que la ontología presenta. No cuentan en ningún recuento: ni como palabra de máquina, ni
 * como extranjerismo, ni para medir una frase. Un tecnicismo se repite porque es el nombre de algo.
 */
import type { Tramo } from './lectura.ts';

const ESPECIALES = /[.*+?^${}()|[\]\\]/gu;
const CACHE = new WeakMap<ReadonlySet<string>, RegExp | null>();

/** Una búsqueda de todos los términos, los largos primero para que «memoria caché» gane a «caché». */
function busqueda(terminos: ReadonlySet<string>): RegExp | null {
  const guardada = CACHE.get(terminos);
  if (guardada !== undefined) return guardada;
  const fuentes = [...terminos]
    .filter((termino) => termino.trim() !== '')
    .sort((a, b) => b.length - a.length)
    .map((termino) => termino.trim().replace(ESPECIALES, '\\$&').replace(/\s+/gu, '\\s+'));
  const creada =
    fuentes.length === 0
      ? null
      : new RegExp(`(?<![\\p{L}\\p{N}])(?:${fuentes.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  CACHE.set(terminos, creada);
  return creada;
}

/** Dónde aparece algún término de la ontología en el texto. */
export function tramosDeTerminos(texto: string, terminos: ReadonlySet<string>): Tramo[] {
  const patron = busqueda(terminos);
  if (patron === null) return [];
  return [...texto.matchAll(patron)].map((encontrado) => ({
    inicio: encontrado.index,
    fin: encontrado.index + encontrado[0].length,
  }));
}

/** Si el tramo cae dentro de alguno de los términos encontrados. */
export const dentroDeTermino = (tramo: Tramo, terminos: readonly Tramo[]): boolean =>
  terminos.some((termino) => termino.inicio <= tramo.inicio && tramo.fin <= termino.fin);
