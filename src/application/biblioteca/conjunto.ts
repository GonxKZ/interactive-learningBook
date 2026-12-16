/**
 * Conjuntos de posiciones guardados como bits.
 *
 * Cada obra del catálogo tiene una posición, y un conjunto dice qué obras están dentro: 1.755 obras caben
 * en 55 números de 32 bits. Cruzar dos filtros es hacer un «y» palabra a palabra, y contar cuántas
 * quedan es sumar los bits encendidos. Por eso filtrar el catálogo entero cuesta microsegundos.
 *
 * La longitud de un conjunto no basta para saber su tamaño (34 y 64 posiciones ocupan dos palabras),
 * así que los bits sobrantes de la última palabra están siempre apagados.
 */
export type Conjunto = Uint32Array;

const BITS = 32;

function palabras(tamano: number): number {
  if (!Number.isSafeInteger(tamano) || tamano < 0)
    throw new RangeError(`Tamaño de conjunto no válido: ${tamano}`);
  return Math.ceil(tamano / BITS);
}

export function vacio(tamano: number): Conjunto {
  return new Uint32Array(palabras(tamano));
}

export function lleno(tamano: number): Conjunto {
  const conjunto = vacio(tamano).fill(0xffff_ffff);
  const sobrantes = conjunto.length * BITS - tamano;
  if (sobrantes > 0) conjunto[conjunto.length - 1] = 0xffff_ffff >>> sobrantes;
  return conjunto;
}

export function conjuntoCon(tamano: number, posiciones: Iterable<number>): Conjunto {
  const conjunto = vacio(tamano);
  for (const posicion of posiciones) {
    if (!Number.isInteger(posicion) || posicion < 0 || posicion >= tamano) {
      throw new RangeError(`La posición ${posicion} no cabe en un conjunto de ${tamano}`);
    }
    conjunto[posicion >>> 5] = (conjunto[posicion >>> 5] ?? 0) | (1 << (posicion & 31));
  }
  return conjunto;
}

export function contiene(conjunto: Conjunto, posicion: number): boolean {
  return (((conjunto[posicion >>> 5] ?? 0) >>> (posicion & 31)) & 1) === 1;
}

/** Bits encendidos en una palabra, sumados por parejas, por cuartetos y por bytes. */
function bitsEn(palabra: number): number {
  const parejas = palabra - ((palabra >>> 1) & 0x5555_5555);
  const cuartetos = (parejas & 0x3333_3333) + ((parejas >>> 2) & 0x3333_3333);
  return Math.imul((cuartetos + (cuartetos >>> 4)) & 0x0f0f_0f0f, 0x0101_0101) >>> 24;
}

export function cuantos(conjunto: Conjunto): number {
  let total = 0;
  for (const palabra of conjunto) total += bitsEn(palabra);
  return total;
}

function combinar(a: Conjunto, b: Conjunto, operar: (x: number, y: number) => number): Conjunto {
  if (a.length !== b.length) {
    throw new RangeError(`No se pueden combinar conjuntos de ${a.length} y ${b.length} palabras`);
  }
  return a.map((palabra, indice) => operar(palabra, b[indice] ?? 0));
}

export function interseccion(a: Conjunto, b: Conjunto): Conjunto {
  return combinar(a, b, (x, y) => x & y);
}

export function union(a: Conjunto, b: Conjunto): Conjunto {
  return combinar(a, b, (x, y) => x | y);
}

/** Lo que está en `a` y no en `b`. */
export function sin(a: Conjunto, b: Conjunto): Conjunto {
  return combinar(a, b, (x, y) => x & ~y);
}

/** Las posiciones del conjunto, de menor a mayor. */
export function posicionesDe(conjunto: Conjunto): readonly number[] {
  const posiciones: number[] = [];
  conjunto.forEach((palabra, indice) => {
    let quedan = palabra;
    while (quedan !== 0) {
      // El bit más bajo encendido, y su lugar contando desde la derecha.
      const bajo = quedan & -quedan;
      posiciones.push(indice * BITS + 31 - Math.clz32(bajo));
      quedan ^= bajo;
    }
  });
  return posiciones;
}
