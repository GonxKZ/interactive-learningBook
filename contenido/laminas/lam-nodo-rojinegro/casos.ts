/**
 * El árbol en cada paso de cada caso, escrito como se lee: una clave, su color y lo que le cuelga a cada lado. De ahí salen
 * los dos dibujos, el rojinegro y el 2-3-4, y también lo que pone en el nodo que está abierto, que es el de la clave 6.
 *
 * Las formas son las que deja `std::map` en libstdc++ 15 al meter 1, 9, 2, 8, 3, 7, 4, 6 y 5 y al quitar la 4 o la 1. Las
 * de en medio, con dos rojos seguidos, son las que deshace al arreglar el árbol.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Color = 'negra' | 'roja';
export interface Rama {
  readonly clave: number;
  readonly color: Color;
  readonly izquierda: Rama | null;
  readonly derecha: Rama | null;
}
const de =
  (color: Color) =>
  (clave: number, izquierda: Rama | null = null, derecha: Rama | null = null): Rama => ({
    ...{ clave, color, izquierda, derecha },
  });
const [negra, roja] = [de('negra'), de('roja')];

/** Un nodo en su sitio: el piso, contando desde la raíz, y a qué claves llevan sus tres punteros. */
export interface Nodo {
  readonly clave: number;
  readonly color: Color;
  readonly piso: number;
  readonly padre: number | null;
  readonly izquierda: number | null;
  readonly derecha: number | null;
}
export const nodosDe = (rama: Rama | null, piso = 0, padre: number | null = null): readonly Nodo[] =>
  rama === null
    ? []
    : [
        ...nodosDe(rama.izquierda, piso + 1, rama.clave),
        {
          ...{ clave: rama.clave, color: rama.color, piso, padre },
          izquierda: rama.izquierda?.clave ?? null,
          derecha: rama.derecha?.clave ?? null,
        },
        ...nodosDe(rama.derecha, piso + 1, rama.clave),
      ];

/** Un nodo del 2-3-4: un negro con los rojos que le cuelgan, y lo que hay por debajo en cada hueco entre sus claves. */
export interface Ancho {
  readonly claves: readonly number[];
  readonly huecos: readonly (Ancho | null)[];
}
export function anchoDe(rama: Rama): Ancho {
  const lado = (hijo: Rama | null): Ancho => {
    if (hijo === null) return { claves: [], huecos: [null] };
    return hijo.color === 'roja' ? anchoDe(hijo) : { claves: [], huecos: [anchoDe(hijo)] };
  };
  const [izquierda, derecha] = [lado(rama.izquierda), lado(rama.derecha)];
  return {
    claves: [...izquierda.claves, rama.clave, ...derecha.claves],
    huecos: [...izquierda.huecos, ...derecha.huecos],
  };
}

/** Una ficha está en su sitio del armazón, al lado de su padre o en su bandeja. */
export type Donde = 'con-su-padre' | 'bandeja';

/** Algo que va de nodo en nodo: la clave que se busca, un iterador o la cuenta de los negros. */
export interface Marca {
  readonly dice: string;
  readonly clave: number;
  /** Si la clave no está en el árbol, el piso del hueco en el que iría. */
  readonly piso?: number;
}

export interface Estado {
  readonly arbol: Rama;
  /** El árbol de antes, mientras lo que cambia no se ha escrito todavía en el nodo que está abierto. */
  readonly sinEscribir: Rama | null;
  /** Las que no están en el armazón. */
  readonly movidas: Readonly<Record<number, Donde>>;
  readonly marca: Marca | null;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

/* ---- Los árboles ---- */

const DOS = roja(2, negra(1), negra(3));
const conLa8 = (izquierda: Rama, nueve = negra(9)): Rama => negra(4, DOS, roja(8, izquierda, nueve));
const NUEVE_CLAVES = conLa8(negra(6, roja(5), roja(7)));
/** Con ocho: todas menos la 5. */
const OCHO_CLAVES = conLa8(negra(7, roja(6)));
/** Con la 5 recién colgada: dos rojas seguidas. */
const CON_DOS_ROJAS = conLa8(negra(7, roja(6, roja(5))));
/** Con siete: antes de la 6. La hoja de en medio está llena. */
const conSiete = (cuatro: Rama): Rama => negra(2, negra(1), roja(8, cuatro, negra(9)));

const fichas = (...claves: readonly number[]): readonly string[] =>
  claves.map((clave) => `ficha-${String(clave)}`);
const alambres = (...claves: readonly number[]): readonly string[] =>
  claves.map((clave) => `alambre-${String(clave)}`);
const filas = (...cuales: readonly string[]): readonly string[] => cuales.map((cual) => `fila-${cual}`);
const en = (donde: Donde, ...claves: readonly number[]): Estado['movidas'] =>
  Object.fromEntries(claves.map((clave) => [clave, donde]));

export const REPOSO: Estado = {
  ...{ arbol: NUEVE_CLAVES, sinEscribir: null, movidas: {}, marca: null, luces: [] },
};
const conMarca = (marca: Marca | null, ...luces: readonly string[]): Estado => ({
  ...{ ...REPOSO, marca, luces },
});
const con = (arbol: Rama, ...luces: readonly string[]): Estado => ({ ...REPOSO, arbol, luces });

/** La clave que se busca, al lado de un nodo por el que pasa. */
const busca = (dice: string, clave: number, ...luces: readonly string[]): Estado =>
  conMarca({ dice, clave }, ...fichas(clave), ...luces);
const cuenta = (dice: string, clave: number, ...camino: readonly number[]): Estado =>
  conMarca({ dice, clave }, ...fichas(...camino), ...alambres(...camino));

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  buscar: [
    busca('5 > 4', 4),
    busca('5 < 8', 8, ...alambres(8)),
    busca('5 < 6', 6, ...alambres(6)),
    busca('5 = 5', 5, ...alambres(5)),
    conMarca(null, ...filas('clave', 'izquierdo')),
  ],
  'buscar-una-que-no-esta': [
    busca('10 > 4', 4),
    busca('10 > 8', 8, ...alambres(8)),
    busca('10 > 9', 9, ...alambres(9)),
    conMarca({ dice: 'nada', clave: 10, piso: 3 }),
  ],
  'la-siguiente': [
    conMarca({ dice: 'it', clave: 6 }, ...filas('derecho')),
    conMarca({ dice: 'it', clave: 7 }, ...fichas(7), ...alambres(7)),
    conMarca({ dice: 'it', clave: 6 }, ...alambres(7), ...filas('padre')),
    conMarca({ dice: 'it', clave: 8 }, ...fichas(8), ...alambres(6)),
  ],
  'contar-negras': [
    cuenta('2 negras', 1, 4, 2, 1),
    cuenta('2 negras', 5, 4, 8, 6, 5),
    cuenta('2 negras', 9, 4, 8, 9),
  ],
  'mismo-arbol': [
    { ...REPOSO, movidas: en('con-su-padre', 2, 8), luces: fichas(2, 4, 8) },
    { ...REPOSO, movidas: en('bandeja', 2, 4, 8), luces: fichas(2, 4, 8) },
    { ...REPOSO, movidas: en('bandeja', 1, 2, 3, 4, 8, 9), luces: fichas(1, 3, 9) },
    { ...REPOSO, movidas: en('bandeja', 1, 2, 3, 4, 5, 6, 7, 8, 9), luces: fichas(1, 3, 5, 6, 7, 9) },
  ],
  'meter-la-10': [
    { ...REPOSO, marca: { dice: '10', clave: 10, piso: 3 }, luces: [...fichas(9), 'bandeja-9'] },
    con(
      conLa8(negra(6, roja(5), roja(7)), negra(9, null, roja(10))),
      ...[...fichas(10), ...alambres(10), 'casilla-10'],
    ),
  ],
  'meter-la-5': [
    { ...con(OCHO_CLAVES, 'bandeja-7'), marca: { dice: '5', clave: 5, piso: 4 } },
    con(CON_DOS_ROJAS, ...fichas(6, 5), ...alambres(6, 5), 'casilla-5'),
    { ...con(NUEVE_CLAVES, ...fichas(6), ...alambres(5, 6, 7)), sinEscribir: CON_DOS_ROJAS },
    con(NUEVE_CLAVES, 'fila-color', ...filas('padre', 'derecho')),
  ],
  'meter-la-6': [
    {
      ...con(conSiete(negra(4, roja(3), roja(7))), ...fichas(3, 4, 7), 'bandeja-7'),
      marca: { dice: '6', clave: 6, piso: 4 },
    },
    con(conSiete(negra(4, roja(3), roja(7, roja(6)))), ...fichas(7, 6), ...alambres(7, 6), 'casilla-6'),
    con(conSiete(roja(4, negra(3), negra(7, roja(6)))), ...fichas(3, 4, 7), 'casilla-4'),
    con(OCHO_CLAVES, ...fichas(4), ...alambres(2, 8)),
  ],
  'quitar-la-4': [
    busca('se va', 4, ...fichas(5), ...alambres(8, 6, 5)),
    con(
      negra(5, DOS, roja(8, negra(6, null, roja(7)), negra(9))),
      ...[...fichas(5), ...alambres(2, 8), 'casilla-5'],
    ),
  ],
  'quitar-la-1': [
    con(negra(4, roja(2, null, negra(3)), roja(8, negra(6, roja(5), roja(7)), negra(9))), 'bandeja-1'),
    con(
      negra(4, negra(2, null, roja(3)), roja(8, negra(6, roja(5), roja(7)), negra(9))),
      ...[...fichas(2, 3), 'casilla-2', 'bandeja-3'],
    ),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
