/** Las cuatro máscaras de `ejemplos/simd-a-mano/indice`, sacadas del texto como las saca el programa. */

/** Cincuenta y seis bytes de JSON y ocho espacios. */
export const TEXTO = '{"id":7,"pie":"a, \\"b\\": {c}","xs":[1,20,300],"ok":true}'.padEnd(64);

/** Las dos tablas del capítulo. Cada una dice de qué clases puede ser un byte, mirando solo la mitad de él. */
export const DE_ABAJO: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 4, 1, 4, 0, 0];
export const DE_ARRIBA: readonly number[] = [0, 0, 1, 2, 0, 4, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0];

const BYTES: readonly number[] = Array.from(TEXTO, (letra) => letra.charCodeAt(0));

/** Lo que tienen en común las dos tablas para ese byte. Si no es cero, es puntuación. */
export const claseDe = (byte: number): number => (DE_ABAJO[byte & 15] ?? 0) & (DE_ARRIBA[byte >> 4] ?? 0);

const puntuacion = BYTES.map((byte) => claseDe(byte) !== 0);

/** Detrás de una barra que cuenta. En `\\` la segunda es una letra más, y no cuenta como barra. */
const escapados = BYTES.reduce<readonly boolean[]>(
  (hechos, _, i) => [...hechos, TEXTO[i - 1] === '\\' && hechos[i - 1] !== true],
  [],
);

const comillas = Array.from(TEXTO, (letra, i) => letra === '"' && escapados[i] !== true);

/** Cada una es el o exclusivo de todas las comillas que hay hasta ella. */
const dentro = comillas.reduce<readonly boolean[]>(
  (hechos, suya, i) => [...hechos, (hechos[i - 1] ?? false) !== suya],
  [],
);

export const MASCARAS = {
  puntuacion,
  comillas,
  dentro,
  'de-verdad': puntuacion.map((suya, i) => suya && dentro[i] !== true),
} as const satisfies Readonly<Record<string, readonly boolean[]>>;
export type Mascara = keyof typeof MASCARAS;

/** Las posiciones de lo que cuenta y de las comillas, de menor a mayor. */
export const INDICE: readonly number[] = BYTES.flatMap((_, i) =>
  MASCARAS['de-verdad'][i] === true || comillas[i] === true ? [i] : [],
);
