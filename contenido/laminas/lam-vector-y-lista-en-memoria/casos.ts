/**
 * Cómo están el vector y la lista en cada paso de cada caso. Aquí solo hay datos: qué número hay en cada casilla y a
 * quién apunta cada dirección. Cómo se dibuja va en `montaje.ts`.
 *
 * El orden en que cambian las cosas en el vector es el de libstdc++ 15: en una mudanza se escribe primero el nuevo y
 * después se copian los demás, y al meter en medio, el último es el primero en correrse. En la lista es el del programa que
 * hay en el capítulo, `lista-a-mano`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export const NUMEROS = [3, 14, 15, 92, 65, 35, 89, 79, 32] as const;
export const HAY = NUMEROS.length;
/** Al meterlos de uno en uno, el trozo se ha ido doblando hasta aquí. */
export const CABEN = 16;
/** El que entra al final y el que entra en medio. */
const [NUEVO, EN_MEDIO] = [38, 7];

/** Un trozo pedido a `malloc`, con lo que hay escrito en cada casilla. */
export interface Trozo {
  readonly caben: number;
  readonly dice: readonly (number | null)[];
}

/** De los nodos se dibujan cuatro, y otro que solo está mientras entra. */
export type Cual = '0' | '1' | '2' | '3' | 'nuevo';
/** A quién apunta una dirección de la lista. El centinela va dentro del objeto. */
export type Destino = Cual | 'los-demas' | 'centinela';

export interface Nodo {
  readonly dice: number;
  readonly siguiente: Destino;
  readonly anterior: Destino;
}

export interface Vector {
  readonly trozo: Trozo | null;
  /** El trozo de antes, desde que se queda corto hasta que se libera. */
  readonly viejo: Trozo | null;
  /** A cuál de los dos apunta el objeto, y hasta qué casilla dice que llega lo usado. */
  readonly apunta: 'trozo' | 'viejo';
  readonly fin: number;
  /** Alguien guardó la dirección del primer número cuando estaba en el trozo de antes. */
  readonly guardada: boolean;
  /** La casilla libre que alguien lee, si lee alguna. */
  readonly leida: number | null;
}

export interface Lista {
  readonly nodos: Readonly<Partial<Record<Cual, Nodo>>>;
  readonly primero: Destino;
  readonly ultimo: Destino;
  readonly cuantos: number;
  readonly losDemas: boolean;
  /** El nodo al que ha llegado quien va contando desde el primero, y de qué pieza se habla mientras tanto. */
  readonly cuenta: { readonly en: '0' | '1' | '2' | '3'; readonly pieza: string } | null;
}

export interface Estado {
  readonly vector: Vector;
  readonly lista: Lista;
  /** Lo que ponen las tiras de debajo cuando no es lo de siempre, por el `id` de cada una. */
  readonly cuenta: Readonly<Record<string, string>>;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const con = (caben: number, ...dice: readonly (number | null)[]): Trozo => ({ caben, dice });
/** Los `n` primeros números en un trozo de `caben` casillas. */
const losPrimeros = (n: number, caben: number): Trozo => con(caben, ...NUMEROS.slice(0, n));

const VECTOR: Vector = {
  trozo: losPrimeros(HAY, CABEN),
  viejo: null,
  apunta: 'trozo',
  fin: HAY,
  guardada: false,
  leida: null,
};
const NODOS = {
  '0': { dice: 3, siguiente: '1', anterior: 'centinela' },
  '1': { dice: 14, siguiente: '2', anterior: '0' },
  '2': { dice: 15, siguiente: '3', anterior: '1' },
  '3': { dice: 92, siguiente: 'los-demas', anterior: '2' },
} as const satisfies Lista['nodos'];
const LISTA: Lista = {
  ...{ nodos: NODOS, primero: '0', ultimo: 'los-demas', cuantos: HAY, losDemas: true },
  cuenta: null,
};

export const REPOSO: Estado = { vector: VECTOR, lista: LISTA, cuenta: {}, luces: [] };

const numero = (cual: number): string => `numero-${String(cual)}`;
const deLaCuenta = (cuenta: Estado['cuenta'], ...luces: readonly string[]): Estado => ({
  ...{ ...REPOSO, cuenta, luces },
});
const delVector = (vector: Partial<Vector>, ...luces: readonly string[]): Estado => ({
  ...{ ...REPOSO, vector: { ...VECTOR, ...vector }, luces },
});
const deLaLista = (lista: Partial<Lista>, ...luces: readonly string[]): Estado => ({
  ...{ ...REPOSO, lista: { ...LISTA, ...lista }, luces },
});

/* ---- El vector ---- */

/** Los `n` primeros, encendidos en el trozo del que salen y en el que los recibe. */
const losDos = (n: number): readonly string[] =>
  NUMEROS.slice(0, n).flatMap((uno) => [numero(uno), `viejo-${String(uno)}`]);

/** Un vector que se acaba de mudar con `n` números: detrás, el trozo del que sale, que se le ha quedado corto. */
const recienMudado = (n: number, caben: number): Estado =>
  delVector({ trozo: losPrimeros(n, caben), viejo: losPrimeros(n - 1, n - 1), fin: n }, ...losDos(n - 1));

const OCHO = losPrimeros(8, 8);
const mudandose = (vector: Partial<Vector>, ...luces: readonly string[]): Estado =>
  delVector({ viejo: OCHO, apunta: 'viejo', fin: 8, guardada: true, ...vector }, ...luces);
const NUEVE = losPrimeros(HAY, CABEN);
const YA_ESTA_EL_NOVENO = con(CABEN, ...OCHO.dice.map(() => null), 32);

const DE_DETRAS = NUMEROS.slice(2);
const HUECO = con(CABEN, 3, 14, null, ...DE_DETRAS);

const CON_EL_38 = con(CABEN, ...NUMEROS, NUEVO);

/* ---- La lista ---- */

const { '0': EL_3, '1': EL_14, '2': EL_15, '3': EL_92 } = NODOS;
const EL_7 = { dice: EN_MEDIO, siguiente: '2', anterior: '1' } as const satisfies Nodo;
const CASI = {
  ...NODOS,
  nuevo: EL_7,
  '2': { ...EL_15, anterior: 'nuevo' },
} as const satisfies Lista['nodos'];
/** Los cordeles del que entra pasan por encima de las tiras, que se quedan sin letra. */
const entraEl7 = (lista: Partial<Lista>, ...luces: readonly string[]): Estado => ({
  ...{ ...deLaLista(lista, ...luces), cuenta: { 'linea-de-la-lista-0': '', 'linea-de-la-lista-1': '' } },
});
const DENTRO = { ...CASI, '1': { ...EL_14, siguiente: 'nuevo' } } as const satisfies Lista['nodos'];
/** Los del 3 y el del 15, que dejan de ver al 14. */
const SALTA = { ...EL_3, siguiente: '2' } as const satisfies Nodo;
const SIN_EL_14 = {
  '0': SALTA,
  '2': { ...EL_15, anterior: '0' },
  '3': EL_92,
} as const satisfies Lista['nodos'];
const VACIA: Partial<Lista> = {
  ...{ nodos: {}, primero: 'centinela', ultimo: 'centinela', cuantos: 0, losDemas: false },
};
const SOLO_EL_3 = { '0': { ...EL_3, siguiente: 'centinela' } } as const satisfies Lista['nodos'];
const CON_UNO: Partial<Lista> = {
  ...{ nodos: SOLO_EL_3, primero: '0', ultimo: '0', cuantos: 1, losDemas: false },
};
const EL_3_Y_EL_14 = {
  '0': EL_3,
  '1': { ...EL_14, siguiente: 'centinela' },
} as const satisfies Lista['nodos'];
const CON_DOS: Partial<Lista> = {
  ...{ nodos: EL_3_Y_EL_14, primero: '0', ultimo: '1', cuantos: 2, losDemas: false },
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'recorrer-el-vector': [
    deLaCuenta({}, 'vector-inicio', 'cordel-inicio'),
    deLaCuenta({ 'linea-0': 'llega entera' }, 'linea-0', numero(3)),
    deLaCuenta({ 'linea-0': 'los ocho suman 392' }, ...NUMEROS.slice(0, 8).map(numero), 'linea-0'),
    deLaCuenta(
      { 'linea-0': 'los ocho suman 392', 'linea-1': 'y 32 más, 424' },
      ...['linea-1', numero(32), 'vector-fin', 'cordel-fin'],
    ),
  ],
  'recorrer-la-lista': [
    deLaCuenta({}, 'lista-primero', 'cordel-primero'),
    deLaCuenta({ 'linea-de-la-lista-0': 'llega entera: va 3' }, 'linea-de-la-lista-0', 'guardado-0'),
    deLaCuenta({ 'linea-de-la-lista-0': 'va 3' }, 'siguiente-0', 'cordel-siguiente-0'),
    deLaCuenta({ 'linea-de-la-lista-0': 'va 3 + 14 = 17' }, 'nodo-1', 'guardado-1'),
    deLaCuenta(
      { 'linea-de-la-lista-0': 'va 3 + 14 = 17', 'linea-de-la-lista-1': 'se pide ahora' },
      ...['siguiente-1', 'cordel-siguiente-1', 'linea-de-la-lista-1'],
    ),
    deLaCuenta(
      { 'linea-de-la-lista-0': 'va 3 + 14 = 17', 'linea-de-la-lista-1': '17 + 15 + 92 = 124' },
      ...['guardado-2', 'guardado-3', 'siguiente-3', 'cordel-siguiente-3'],
    ),
  ],
  'el-cuarto-en-cada-una': [
    delVector({}, 'vector-inicio', 'cordel-inicio'),
    delVector({}, numero(92)),
    deLaLista(
      { cuenta: { en: '0', pieza: 'lista/primero' } },
      ...['cuenta', 'nodo-0', 'lista-primero', 'cordel-primero'],
    ),
    deLaLista(
      { cuenta: { en: '1', pieza: 'nodo/siguiente' } },
      ...['cuenta', 'nodo-1', 'siguiente-0', 'cordel-siguiente-0'],
    ),
    deLaLista(
      { cuenta: { en: '2', pieza: 'nodo/siguiente' } },
      ...['cuenta', 'nodo-2', 'siguiente-1', 'cordel-siguiente-1'],
    ),
    deLaLista(
      { cuenta: { en: '3', pieza: 'nodo/siguiente' } },
      ...['cuenta', 'nodo-3', 'siguiente-2', 'cordel-siguiente-2', 'guardado-3'],
    ),
  ],
  'leer-una-casilla-libre': [
    delVector({}, 'vector-inicio', 'cordel-inicio'),
    delVector({ leida: 12 }),
    delVector({}, 'vector-fin', 'cordel-fin'),
  ],
  'meter-uno-al-final': [
    delVector({}, 'vector-fin', 'cordel-fin', 'vector-tope', 'cordel-tope'),
    delVector({ trozo: CON_EL_38 }, numero(NUEVO)),
    delVector({ trozo: CON_EL_38, fin: HAY + 1 }, 'vector-fin', 'cordel-fin'),
  ],
  'desde-cero': [
    delVector({ trozo: null, fin: 0 }, 'vector-inicio', 'vector-fin', 'vector-tope'),
    delVector({ trozo: losPrimeros(1, 1), fin: 1 }, numero(3)),
    recienMudado(2, 2),
    recienMudado(3, 4),
    recienMudado(5, 8),
    recienMudado(9, 16),
  ],
  'el-noveno-no-cabe': [
    mudandose({ trozo: null }, 'vector-fin', 'vector-tope', 'cordel-fin', 'cordel-tope'),
    mudandose({ trozo: con(CABEN) }, 'vector-tope'),
    mudandose({ trozo: YA_ESTA_EL_NOVENO }, numero(32)),
    mudandose({ trozo: NUEVE }, ...losDos(8)),
    delVector(
      { viejo: con(8), guardada: true },
      ...['vector-inicio', 'vector-fin', 'vector-tope', 'cordel-inicio', 'cordel-fin', 'cordel-tope'],
      ...['guardada', 'cordel-guardada'],
    ),
  ],
  'meter-en-medio-del-vector': [
    delVector(
      { trozo: con(CABEN, ...NUMEROS.slice(0, 8), null, 32), fin: HAY + 1 },
      numero(32),
      'vector-fin',
    ),
    delVector({ trozo: HUECO, fin: HAY + 1 }, ...DE_DETRAS.map(numero)),
    delVector({ trozo: con(CABEN, 3, 14, EN_MEDIO, ...DE_DETRAS), fin: HAY + 1 }, numero(EN_MEDIO)),
  ],
  'meter-en-medio-de-la-lista': [
    entraEl7(
      { nodos: { ...NODOS, nuevo: EL_7 } },
      ...['guardado-nuevo', 'nodo-nuevo', 'cordel-siguiente-nuevo', 'cordel-anterior-nuevo'],
    ),
    entraEl7({ nodos: CASI }, 'anterior-2', 'cordel-anterior-2'),
    entraEl7({ nodos: DENTRO, cuantos: HAY + 1 }, 'siguiente-1', 'cordel-siguiente-1', 'lista-cuantos'),
  ],
  'quitar-el-14': [
    deLaLista({}, 'siguiente-1', 'anterior-1', 'cordel-siguiente-1', 'cordel-anterior-1'),
    deLaLista({ nodos: { ...NODOS, '0': SALTA } }, 'siguiente-0', 'cordel-siguiente-0'),
    deLaLista({ nodos: { ...SIN_EL_14, '1': EL_14 } }, 'anterior-2', 'cordel-anterior-2'),
    deLaLista({ nodos: SIN_EL_14, cuantos: HAY - 1 }, 'lista-cuantos'),
  ],
  'lista-vacia': [
    deLaLista(VACIA, 'lista-primero', 'lista-ultimo', 'cordel-primero', 'cordel-ultimo'),
    deLaLista(
      CON_UNO,
      ...['lista-primero', 'cordel-primero', 'lista-ultimo', 'cordel-ultimo'],
      ...['siguiente-0', 'cordel-siguiente-0', 'anterior-0', 'cordel-anterior-0'],
    ),
    deLaLista(
      CON_DOS,
      ...['lista-ultimo', 'cordel-ultimo', 'siguiente-0', 'cordel-siguiente-0'],
      ...['siguiente-1', 'cordel-siguiente-1', 'anterior-1', 'cordel-anterior-1'],
    ),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
