/**
 * Los bancos de la memoria compartida, tal como los cuenta la guía de CUDA 13.5 (p. 81): 32 bancos,
 * palabras de 32 bits seguidas en bancos seguidos y una palabra por banco en cada ciclo. Si dos carriles
 * piden palabras distintas del mismo banco, la petición se parte en tantas pasadas como haga falta; si
 * piden la misma palabra, una sola lectura llega a todos.
 */

/** Bancos de la memoria compartida desde la capacidad de cómputo 5.0. */
export const BANCOS = 32;

/** Carriles de un warp. */
export const CARRILES = 32;

/** Cada banco entrega una palabra de 4 bytes por ciclo. */
export const BYTES_POR_PALABRA = 4;

export const bancoDe = (palabra: number): number => palabra % BANCOS;

/** Lo que entrega un banco en una pasada: una palabra, a todos los carriles que la piden. */
export interface Entrega {
  readonly banco: number;
  readonly palabra: number;
  readonly carriles: readonly number[];
}

/** Las entregas de una pasada, de banco en banco y como mucho una por banco. */
export type Pasada = readonly Entrega[];

interface Cola {
  readonly palabra: number;
  readonly carriles: number[];
}

/**
 * Reparte en pasadas la petición de un warp: la palabra que pide cada carril, `null` si no pide nada.
 *
 * Cada banco atiende primero a la palabra del carril más bajo que le pide algo. La guía no dice en qué
 * orden atiende a las demás, así que ese orden es una forma de contarlo; el número de pasadas, no.
 */
export function repartir(palabras: readonly (number | null)[]): readonly Pasada[] {
  const colas = new Map<number, Cola[]>();
  palabras.forEach((palabra, carril) => {
    if (palabra === null) return;
    const banco = bancoDe(palabra);
    const cola = colas.get(banco) ?? [];
    const pedida = cola.find((otra) => otra.palabra === palabra);
    if (pedida === undefined) cola.push({ palabra, carriles: [carril] });
    else pedida.carriles.push(carril);
    colas.set(banco, cola);
  });
  const bancos = [...colas.entries()].sort(([a], [b]) => a - b);
  const total = Math.max(0, ...bancos.map(([, cola]) => cola.length));
  return Array.from({ length: total }, (_, numero) =>
    bancos.flatMap(([banco, cola]) => {
      const turno = cola[numero];
      return turno === undefined ? [] : [{ banco, palabra: turno.palabra, carriles: [...turno.carriles] }];
    }),
  );
}

/** Cuántas pasadas necesita la petición: el mayor número de palabras distintas que se piden a un banco. */
export const pasadasNecesarias = (palabras: readonly (number | null)[]): number => repartir(palabras).length;
