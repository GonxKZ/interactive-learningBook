/**
 * Encontrar qué nombre quería escribir alguien que se ha equivocado en una letra.
 */

/**
 * Cuántas letras hay que poner, quitar, cambiar o intercambiar con la de al lado para ir de una palabra a
 * otra. Es la distancia de Damerau y Levenshtein sin volver sobre lo ya intercambiado.
 */
export function distancia(a: string, b: string): number {
  const deA = Array.from(a);
  const deB = Array.from(b);
  let antepenultima: readonly number[] = [];
  let anterior: readonly number[] = Array.from({ length: deB.length + 1 }, (_, j) => j);
  for (const [i, letraA] of deA.entries()) {
    const fila = [i + 1];
    for (const [j, letraB] of deB.entries()) {
      const cambiando = (anterior[j] ?? 0) + (letraA === letraB ? 0 : 1);
      const quitando = (anterior[j + 1] ?? 0) + 1;
      const poniendo = (fila[j] ?? 0) + 1;
      let mejor = Math.min(cambiando, quitando, poniendo);
      if (i > 0 && j > 0 && letraA === deB[j - 1] && deA[i - 1] === letraB) {
        mejor = Math.min(mejor, (antepenultima[j - 1] ?? 0) + 1);
      }
      fila.push(mejor);
    }
    antepenultima = anterior;
    anterior = fila;
  }
  return anterior[deB.length] ?? 0;
}

const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * El candidato que más se parece, o `null` si ninguno se parece bastante: se admite una letra distinta por
 * cada tres. Las tildes y las mayúsculas no cuentan como diferencia.
 */
export function masParecido(palabra: string, candidatos: Iterable<string>): string | null {
  const buscada = sinTildes(palabra);
  let mejor: string | null = null;
  let menor = Math.floor(Array.from(palabra).length / 3) + 1;
  for (const candidato of candidatos) {
    const separacion = candidato === palabra ? Infinity : distancia(buscada, sinTildes(candidato));
    if (separacion < menor) {
      menor = separacion;
      mejor = candidato;
    }
  }
  return mejor;
}

/** Cómo se dice en L lo que otros lenguajes escriben de otra manera. */
const DE_OTROS_LENGUAJES: ReadonlyMap<string, string> = new Map([
  ['if', 'si'],
  ['else', 'sino'],
  ['elif', 'sino si'],
  ['for', 'para'],
  ['in', 'en'],
  ['let', 'sea'],
  ['const', 'sea'],
  ['auto', 'sea'],
  ['function', 'fn'],
  ['def', 'fn'],
  ['fun', 'fn'],
  ['struct', 'estructura'],
  ['class', 'estructura'],
  ['return', 'devuelve'],
  ['true', 'cierto'],
  ['false', 'falso'],
  ['verdadero', 'cierto'],
  ['and', 'y'],
  ['or', 'o'],
  ['not', 'no'],
  ['print', 'escribe'],
  ['println', 'escribe'],
  ['printf', 'escribe'],
  ['sqrt', 'raiz'],
  ['floor', 'suelo'],
  ['str', 'texto'],
  ['int', 'Ent'],
  ['long', 'Ent'],
  ['float', 'Num'],
  ['double', 'Num'],
  ['bool', 'Bool'],
  ['string', 'Texto'],
  ['String', 'Texto'],
  ['void', 'Nada'],
]);

export const enL = (palabra: string): string | null => DE_OTROS_LENGUAJES.get(palabra) ?? null;
