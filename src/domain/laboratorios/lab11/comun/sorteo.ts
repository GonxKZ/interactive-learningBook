/**
 * Azar que depende de una clave y no del orden en que se pide.
 *
 * El generador de `#dominio/azar` es una sucesión: cada tirada depende de las anteriores. En una red
 * simulada eso estorba. Si el retraso de un mensaje dependiera de cuántos se han enviado antes, dos
 * historias que solo se diferencian en el orden de dos sucesos independientes darían retrasos
 * distintos a todos los mensajes que vienen después, y no se podrían reconocer como la misma.
 *
 * Aquí cada sorteo se identifica con una clave («s1-7» es el séptimo mensaje de S1) y sale siempre
 * igual para la misma semilla. La clave se resume con FNV-1a de 32 bits y el resumen pasa por un paso
 * de mulberry32, que es el generador del dominio, para que claves parecidas den valores sin relación.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

const BASE_FNV = 0x811c9dc5;
const PRIMO_FNV = 0x01000193;
/** Constante de mezcla de MurmurHash3: separa semillas consecutivas antes de combinarlas con la clave. */
const MEZCLA_DE_SEMILLA = 0x9e3779b1;

function resumir(semilla: number, clave: string): number {
  let resumen = (BASE_FNV ^ Math.imul(semilla >>> 0, MEZCLA_DE_SEMILLA)) >>> 0;
  for (let posicion = 0; posicion < clave.length; posicion += 1) {
    resumen = Math.imul(resumen ^ clave.charCodeAt(posicion), PRIMO_FNV) >>> 0;
  }
  return resumen;
}

/** Un real en [0, 1) que solo depende de la semilla y de la clave. */
export function sortear(semilla: number, clave: string): number {
  return tirarReal(crearAzar(resumir(semilla, clave))).valor;
}

/** Un entero en [minimo, maximo], ambos incluidos, que solo depende de la semilla y de la clave. */
export function sortearEntero(semilla: number, clave: string, minimo: number, maximo: number): number {
  if (!Number.isInteger(minimo) || !Number.isInteger(maximo) || minimo > maximo) {
    throw new RangeError(`Intervalo de enteros no válido: [${minimo}, ${maximo}]`);
  }
  return minimo + Math.floor(sortear(semilla, clave) * (maximo - minimo + 1));
}
