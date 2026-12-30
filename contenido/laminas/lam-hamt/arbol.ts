/**
 * El árbol de la lámina. Hace las mismas cuentas que `trie.py` y guarda lo mismo que el de CPython: un nodo hecho no se
 * cambia nunca, y lo que no hace falta rehacer es el mismo objeto en el árbol de antes y en el de ahora.
 */

export interface Pareja {
  readonly clave: string;
  readonly vale: number;
}
export interface Nodo {
  /** Un bit a 1 por cada rama que existe. */
  readonly mapa: number;
  /** Uno por cada 1 del mapa, empezando por el de más abajo. */
  readonly huecos: readonly Hueco[];
}
/** Las parejas que tienen el mismo hash. No hay bits que las separen, y van una detrás de otra. */
export interface Fila {
  readonly iguales: readonly [Pareja, ...Pareja[]];
}
export type Hueco = Pareja | Nodo | Fila;

export const esNodo = (hueco: Hueco): hueco is Nodo => 'mapa' in hueco;
export const esFila = (hueco: Hueco): hueco is Fila => 'iguales' in hueco;
export const esPareja = (hueco: Hueco): hueco is Pareja => 'clave' in hueco;

/** De una clave, un número de 32 bits. */
export type HashDe = (clave: string) => number;

/** El de `zlib`, que es el que usan los programas del capítulo. */
export const crc32: HashDe = (texto) => {
  let resto = 0xffffffff;
  for (const byte of new TextEncoder().encode(texto)) {
    resto ^= byte;
    for (let bit = 0; bit < 8; bit += 1) resto = (resto >>> 1) ^ ((resto & 1) === 1 ? 0xedb88320 : 0);
  }
  return ~resto >>> 0;
};

export const POR_GRUPO = 5;
export const RAMAS = 2 ** POR_GRUPO;
const BITS_DEL_HASH = 32;
/** Seis grupos de cinco bits y uno de dos. */
export const GRUPOS = Math.ceil(BITS_DEL_HASH / POR_GRUPO);

/** El número que dan los cinco bits que se miran en ese nivel. */
export const ramaDe = (hash: number, nivel = 0): number => (hash >>> (POR_GRUPO * nivel)) & (RAMAS - 1);
export const gruposDe = (hash: number): readonly number[] =>
  Array.from({ length: GRUPOS }, (_, nivel) => ramaDe(hash, nivel));

/** Los bits que están a 1, empezando por el de más abajo. */
export const unosDe = (mapa: number): readonly number[] =>
  Array.from({ length: RAMAS }, (_, bit) => bit).filter((bit) => ((mapa >>> bit) & 1) === 1);
/** Cuántos unos hay a la derecha de un bit, que es el número de su hueco. */
export const huecoDe = (mapa: number, rama: number): number =>
  unosDe(mapa).filter((bit) => bit < rama).length;
const enLaRama = ({ mapa, huecos }: Nodo, rama: number): Hueco | undefined =>
  unosDe(mapa).includes(rama) ? huecos[huecoDe(mapa, rama)] : undefined;

export const VACIO: Nodo = { mapa: 0, huecos: [] };

/** Lo que queda en un hueco en el que ya había una pareja, o una fila, cuando llega otra clave. */
function conLasDos(hay: Pareja | Fila, nueva: Pareja, hashDe: HashDe, nivel: number): Nodo | Fila {
  const juntas: Fila['iguales'] = esFila(hay) ? hay.iguales : [hay];
  const suyo = hashDe(juntas[0].clave);
  if (suyo === hashDe(nueva.clave)) return { iguales: [...juntas, nueva] };
  return pone({ mapa: (1 << ramaDe(suyo, nivel)) >>> 0, huecos: [hay] }, nueva, hashDe, nivel);
}

/** El árbol con una pareja más, o con otro valor en una clave que ya estaba. Si no cambia nada, el mismo árbol. */
export function pone(nodo: Nodo, nueva: Pareja, hashDe: HashDe = crc32, nivel = 0): Nodo {
  const { mapa, huecos } = nodo;
  const rama = ramaDe(hashDe(nueva.clave), nivel);
  const cual = huecoDe(mapa, rama);
  const hay = enLaRama(nodo, rama);
  if (hay === undefined)
    return { mapa: (mapa | (1 << rama)) >>> 0, huecos: huecos.toSpliced(cual, 0, nueva) };
  const queda = (): Hueco => {
    if (esNodo(hay)) return pone(hay, nueva, hashDe, nivel + 1);
    if (esFila(hay) || hay.clave !== nueva.clave) return conLasDos(hay, nueva, hashDe, nivel + 1);
    return hay.vale === nueva.vale ? hay : nueva;
  };
  const nuevo = queda();
  return nuevo === hay ? nodo : { mapa, huecos: huecos.with(cual, nuevo) };
}

/** El árbol sin una clave. Un nodo de abajo que se queda con una sola pareja desaparece, y ella sube a su hueco. */
export function quita(nodo: Nodo, clave: string, hashDe: HashDe = crc32, nivel = 0): Nodo {
  const { mapa, huecos } = nodo;
  const rama = ramaDe(hashDe(clave), nivel);
  const cual = huecoDe(mapa, rama);
  const hay = enLaRama(nodo, rama);
  if (hay === undefined || esFila(hay)) return nodo;
  if (esPareja(hay))
    return hay.clave === clave
      ? { mapa: (mapa & ~(1 << rama)) >>> 0, huecos: huecos.toSpliced(cual, 1) }
      : nodo;
  const abajo = quita(hay, clave, hashDe, nivel + 1);
  if (abajo === hay) return nodo;
  const [sola, ...mas] = abajo.huecos;
  const sube = sola !== undefined && mas.length === 0 && esPareja(sola);
  return { mapa, huecos: huecos.with(cual, sube ? sola : abajo) };
}

/** Lo que se hace al buscar una clave: los nodos por los que se pasa y las claves con las que se compara. */
export interface Busqueda {
  readonly camino: readonly { readonly nodo: Nodo; readonly rama: number; readonly existe: boolean }[];
  readonly comparadas: readonly string[];
  readonly vale: number | null;
}
export function busca(raiz: Nodo, clave: string, hashDe: HashDe = crc32): Busqueda {
  const baja = (nodo: Nodo, nivel: number): Busqueda => {
    const rama = ramaDe(hashDe(clave), nivel);
    const hay = enLaRama(nodo, rama);
    const aqui = { nodo, rama, existe: hay !== undefined };
    if (hay === undefined) return { camino: [aqui], comparadas: [], vale: null };
    if (esNodo(hay)) {
      const { camino, ...resto } = baja(hay, nivel + 1);
      return { ...resto, camino: [aqui, ...camino] };
    }
    const parejas = esFila(hay) ? hay.iguales : [hay];
    const cual = parejas.findIndex((una) => una.clave === clave);
    return {
      camino: [aqui],
      comparadas: parejas.slice(0, cual < 0 ? parejas.length : cual + 1).map((una) => una.clave),
      vale: parejas[cual]?.vale ?? null,
    };
  };
  return baja(raiz, 0);
}

/** Los nodos y las filas que cuelgan de una raíz, con ella delante. */
export const nodosDe = (raiz: Nodo): readonly (Nodo | Fila)[] => [
  raiz,
  ...raiz.huecos.flatMap((hueco) => (esNodo(hueco) ? nodosDe(hueco) : esFila(hueco) ? [hueco] : [])),
];
