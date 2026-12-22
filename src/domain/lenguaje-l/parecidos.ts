/**
 * Encontrar qué nombre quería escribir alguien que se ha equivocado en una letra.
 */
import { PALABRAS_RESERVADAS, type PalabraReservada } from './fichas.ts';

/**
 * Cuántas letras hay que poner, quitar, cambiar o intercambiar con la de al lado para ir de una palabra a
 * otra. Es la distancia de Damerau y Levenshtein sin volver sobre lo ya intercambiado. Si llega a `tope`, da
 * `tope` sin acabar la cuenta.
 */
export function distancia(a: string, b: string, tope = Infinity): number {
  // Con bucles y listas de números: en un programa con muchos nombres mal escritos se llama miles de veces.
  let antepenultima: number[] = [];
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 0; i < a.length; i += 1) {
    const fila = [i + 1];
    let menor = i + 1;
    for (let j = 0; j < b.length; j += 1) {
      const cambiando = (anterior[j] ?? 0) + (a.charCodeAt(i) === b.charCodeAt(j) ? 0 : 1);
      let mejor = Math.min(cambiando, (anterior[j + 1] ?? 0) + 1, (fila[j] ?? 0) + 1);
      if (a.charCodeAt(i) === b.charCodeAt(j - 1) && a.charCodeAt(i - 1) === b.charCodeAt(j)) {
        mejor = Math.min(mejor, (antepenultima[j - 1] ?? 0) + 1);
      }
      fila.push(mejor);
      menor = Math.min(menor, mejor);
    }
    if (menor >= tope) return tope;
    antepenultima = anterior;
    anterior = fila;
  }
  return anterior[b.length] ?? 0;
}

const TILDES = 'áéíóúüñ';
const SIN_TILDES = 'aeiouun';
/** Los nombres de L solo llevan estas. Quitarlas a mano es mucho más rápido que descomponer el texto entero. */
const sinTildes = (nombre: string): string =>
  nombre.toLowerCase().replace(/[áéíóúüñ]/gu, (letra) => SIN_TILDES.charAt(TILDES.indexOf(letra)));

/**
 * El candidato que más se parece, o `null` si ninguno se parece bastante: se admite una letra distinta por
 * cada tres. Las tildes y las mayúsculas no cuentan como diferencia.
 */
export function masParecido(palabra: string, candidatos: Iterable<string>): string | null {
  const buscada = sinTildes(palabra);
  let mejor: string | null = null;
  let menor = Math.floor(palabra.length / 3) + 1;
  for (const candidato of candidatos) {
    // Entre dos palabras hay por lo menos tantos cambios como letras tiene una más que otra.
    if (candidato === palabra || Math.abs(candidato.length - palabra.length) >= menor) continue;
    const separacion = distancia(buscada, sinTildes(candidato), menor);
    if (separacion < menor) {
      menor = separacion;
      mejor = candidato;
    }
  }
  return mejor;
}

/** Parecidos que se buscan como mucho al analizar un programa. */
export const PARECIDOS_MAXIMOS = 100;

/**
 * `masParecido` para una etapa entera. Compara cada nombre malo con todos los buenos, así que un programa con
 * quinientos de cada tardaría segundos: a partir del máximo deja de buscar, y esos errores salen sin sugerencia.
 */
export function buscadorDeParecidos(): typeof masParecido {
  let quedan = PARECIDOS_MAXIMOS;
  return (palabra, candidatos) => {
    quedan -= 1;
    return quedan < 0 ? null : masParecido(palabra, candidatos);
  };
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
  ['func', 'fn'],
  ['función', 'fn'],
  ['funcion', 'fn'],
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

/**
 * La palabra reservada que se quería escribir, si se parece a una o es su principio. Del principio se piden
 * tres letras: con menos, casi cualquier nombre corto lo sería.
 */
export function reservadaParecida(palabra: string): PalabraReservada | null {
  const parecida = masParecido(palabra, PALABRAS_RESERVADAS);
  const porElPrincipio = (reservada: string): boolean => palabra.length >= 3 && reservada.startsWith(palabra);
  return (
    PALABRAS_RESERVADAS.find((reservada) => reservada === parecida) ??
    PALABRAS_RESERVADAS.find(porElPrincipio) ??
    null
  );
}

export const enL = (palabra: string): string | null => DE_OTROS_LENGUAJES.get(palabra) ?? null;
