/**
 * Qué hay en el nodo del árbol B+ y qué líneas han llegado en cada paso. Las claves son los múltiplos de 4, del 4 al 80, y
 * los cuatro nodos sueltos son los que mira la misma búsqueda en un árbol binario con las quince primeras.
 *
 * Los bytes son los de `ArbolMas<256>::Interior`. El nodo con un solo puntero reparte 256 bytes como reparte 64 el
 * `ArbolCsb` del capítulo. Lo que se mueve al meter una clave es lo que mueve `insertar`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Lo que cabe en el nodo, y en cuál de sus cuatro líneas cae cada cosa. */
export const CLAVES = 20;
export const HIJOS = CLAVES + 1;
/** Con un puntero para todos: 256 bytes, menos los 8 suyos y los 4 de la cuenta, a 4 por clave. */
export const CON_UN_PUNTERO = (256 - 8 - 4) / 4;

export type Linea = 0 | 1 | 2 | 3;

export interface Nodo {
  /** Las claves, en su casilla. Donde se está haciendo sitio para una hay `null`, y detrás de la última están las vacías. */
  readonly claves: readonly (number | null)[];
  /** Los hijos, por la clave que tienen a la izquierda. El primero no tiene ninguna, y es el 0. */
  readonly hijos: readonly (number | null)[];
  /** Las líneas que ya están en la caché. De las otras no se sabe qué ponen. */
  readonly estan: readonly Linea[];
  /** Con un puntero para todos los hijos, cuántas casillas de clave se han puesto. Con uno para cada hijo, `null`. */
  readonly conUnPuntero: number | null;
}

export interface Estado {
  readonly nodo: Nodo;
  /** Si el nodo se ha partido: la clave que ha subido y las que se ha llevado el nuevo. */
  readonly partido: { readonly sube: number; readonly nuevo: readonly number[] } | null;
  /** El hijo que se acaba de pedir, por la clave que tiene a la izquierda, y lo que cuelga de él. */
  readonly pide: { readonly hijo: number; readonly guarda: string } | null;
  /** Cuántos de los cuatro nodos sueltos han llegado. */
  readonly sueltos: number;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

/** Los cuatro del árbol binario, con la clave de cada uno y por dónde sigue quien busca el 39. */
export const SUELTOS = [
  { clave: 32, por: 'derecho' },
  { clave: 48, por: 'izquierdo' },
  { clave: 40, por: 'izquierdo' },
  { clave: 36, por: 'derecho' },
] as const;

const LAS_CLAVES = Array.from({ length: CLAVES }, (_, i) => 4 * (i + 1));
const nodoCon = (claves: Nodo['claves']): Nodo => ({
  ...{ claves, hijos: [0, ...claves], estan: [0, 1, 2, 3], conUnPuntero: null },
});
const LLENO = nodoCon(LAS_CLAVES);
/** Uno lleno se parte por la mitad: diez se quedan, la undécima sube y las nueve de detrás van a un nodo nuevo. */
const LA_MITAD = nodoCon(LAS_CLAVES.slice(0, CLAVES / 2));
const [SUBE = 0, ...SE_VAN] = LAS_CLAVES.slice(CLAVES / 2);
const PARTIDO = { sube: SUBE, nuevo: SE_VAN } as const satisfies Estado['partido'];

export const REPOSO: Estado = {
  ...{ nodo: LLENO, partido: null, pide: null, sueltos: SUELTOS.length },
  luces: [],
};

const menoresQue = (x: number, { claves }: Nodo): readonly number[] =>
  claves.filter((una) => una !== null).filter((una) => una < x);
const lasClaves = (...claves: readonly number[]): readonly string[] =>
  claves.map((una) => `clave-${String(una)}`);
const elHijo = (despuesDe: number): string => `hijo-${String(despuesDe)}`;

/** Lo que ha llegado y, encendidas, las claves menores que la buscada y el hijo que toca. */
const buscando = (x: number, estan: readonly Linea[], nodo = LLENO): Estado => {
  const menores = menoresQue(x, nodo);
  return {
    ...{ ...REPOSO, nodo: { ...nodo, estan } },
    luces: [...lasClaves(...menores), elHijo(menores.at(-1) ?? 0)],
  };
};
const delNodo = (nodo: Partial<Nodo>, ...luces: readonly string[]): Estado => ({
  ...{ ...REPOSO, nodo: { ...LLENO, ...nodo }, luces },
});

const delSuelto = (cual: number): readonly string[] =>
  ['clave', 'puntero', 'cordel'].map((que) => `${que}-del-${String(cual)}`);
/** Han llegado `cuantos`. Se lee el último y se ha pedido el que va detrás. */
const llegan = (cuantos: number): Estado => ({
  ...{ ...REPOSO, sueltos: cuantos },
  luces: [...(cuantos === 0 ? [] : delSuelto(cuantos - 1)), `linea-del-${String(cuantos)}`],
});

const DE_DETRAS = [24, 28, 32, 36, 40];
const CORRIDAS = [4, 8, 12, 16, 20, null, ...DE_DETRAS];
const CON_EL_22 = nodoCon([4, 8, 12, 16, 20, 22, ...DE_DETRAS]);

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'en-el-nodo': [
    delNodo({ estan: [] }, 'linea-0', 'linea-1'),
    { ...buscando(39, [0, 1]), luces: lasClaves(...menoresQue(39, LLENO)) },
    buscando(39, [0, 1, 2]),
    {
      ...delNodo({ estan: [0, 1, 2] }, elHijo(36), 'linea-del-hijo'),
      pide: { hijo: 36, guarda: 'del 37 al 40' },
    },
  ],
  'en-el-binario': [0, 1, 2, 3, 4].map(llegan),
  'segun-la-clave': [buscando(10, [0, 1]), buscando(39, [0, 1, 2]), buscando(77, [0, 1, 3])],
  'los-extremos': [buscando(3, [0, 1]), buscando(90, [0, 1, 3])],
  'esta-escrita': [{ ...buscando(36, [0, 1]), luces: lasClaves(36) }, buscando(36, [0, 1, 2])],
  'a-medio-llenar': [delNodo(LA_MITAD, 'cuenta'), buscando(39, [0, 1, 2], LA_MITAD), buscando(39, [0, 1, 2])],
  'meter-una': [
    delNodo(LA_MITAD, ...lasClaves(20, 24), elHijo(20)),
    delNodo(nodoCon(CORRIDAS), ...lasClaves(...DE_DETRAS), ...DE_DETRAS.map(elHijo)),
    delNodo(CON_EL_22, ...lasClaves(22), elHijo(22), 'cuenta'),
  ],
  'no-cabe': [
    delNodo({}, 'cuenta', elHijo(20)),
    { ...delNodo(LA_MITAD, ...lasClaves(SUBE, ...SE_VAN)), partido: PARTIDO },
    { ...delNodo(CON_EL_22, ...lasClaves(22), elHijo(22), 'cuenta'), partido: PARTIDO },
  ],
  'un-solo-puntero': [
    delNodo({}, ...LLENO.hijos.map((uno) => elHijo(uno ?? 0))),
    delNodo({ conUnPuntero: CLAVES, hijos: [] }, 'primero'),
    delNodo(
      { conUnPuntero: CON_UN_PUNTERO, hijos: [] },
      ...Array.from({ length: CON_UN_PUNTERO }, (_, i) => `mas-${String(i)}`),
    ),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
