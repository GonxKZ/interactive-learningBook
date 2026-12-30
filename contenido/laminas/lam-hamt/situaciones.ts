/** Qué hay en la mesa en cada paso de cada recorrido: la palabra, los dos árboles y lo que ya está hecho del nuevo. */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';
import { crc32, pone, quita, VACIO } from './arbol.ts';
import type { HashDe, Nodo } from './arbol.ts';

/** De dónde sale el número de 32 bits. Con números, `hash` es el de Python, que los deja como están. */
export const FUNCIONES = {
  crc32,
  'siempre 7': () => 7,
  hash: Number,
} as const satisfies Readonly<Record<string, HashDe>>;

/** Un nodo, por el sitio que ocupa en la mesa. */
export type Sitio = 'ahora' | 'antes' | 'hijo' | 'nieto';
/** Lo que se hace para una versión nueva. */
type DeLaNueva = 'pareja' | 'nodo' | 'raiz';

export interface Estado {
  readonly palabra: string;
  readonly funcion: keyof typeof FUNCIONES;
  /** Cuántos grupos de bits se han leído, empezando por la derecha. */
  readonly leidos: number;
  /** Las dos versiones del árbol, ya acabadas. Cuando solo se busca, no hay más que una. */
  readonly antes: Nodo | null;
  readonly ahora: Nodo;
  /** La raíz de ahora es de las de treinta y dos huecos. Con dieciséis ramas puede serlo o no. */
  readonly completa: boolean;
  /** Lo que no hay de la versión nueva, porque aún no se ha hecho o porque ya se ha liberado. */
  readonly falta: readonly DeLaNueva[];
  /** El bit del mapa que se está mirando, y si se han contado ya los unos que tiene a la derecha. */
  readonly mira: { readonly en: Sitio; readonly rama: number; readonly cuenta: boolean } | null;
  /** La clave junto a la que se ha puesto la palabra, para compararlas. */
  readonly compara: string | null;
  /** Nadie guarda ya la versión de antes, y se ha liberado lo que solo usaba ella. */
  readonly soltada: boolean;
  /** Lo que se enciende, por el principio de su nombre. */
  readonly luce: readonly string[];
}

const con = (palabras: readonly string[], desde: Nodo = VACIO, hashDe: HashDe = crc32): Nodo =>
  palabras.reduce((nodo, clave) => pone(nodo, { clave, vale: clave.length }, hashDe), desde);

/** Las cuatro del capítulo, y las mismas con «taza», que va por la rama de «mesa». */
export const CUATRO = con(['cama', 'mesa', 'silla', 'lámpara']);
export const CINCO = con(['taza'], CUATRO);
/** Las que tienen el mismo hash, y tres que empiezan igual. */
export const IGUALES = con(['descosido', 'limosnador']);
const TRES = con(['mesa', 'taza', 'mancha']);
const POR_LA_SIETE = con(['cama', 'mesa', 'silla', 'lámpara', 'taza'], VACIO, FUNCIONES['siempre 7']);
const numeros = (hasta: number): Nodo =>
  Array.from({ length: hasta }, (_, n) => String(n)).reduce(
    (nodo, clave) => pone(nodo, { clave, vale: Number(clave) }, FUNCIONES.hash),
    VACIO,
  );
const QUINCE = numeros(15);
const DIECISEIS = pone(QUINCE, { clave: '15', vale: 15 }, FUNCIONES.hash);
const DIECISIETE = pone(DIECISEIS, { clave: '16', vale: 16 }, FUNCIONES.hash);

export const REPOSO: Estado = {
  palabra: 'silla',
  funcion: 'crc32',
  leidos: 7,
  antes: CUATRO,
  ahora: CINCO,
  completa: false,
  falta: [],
  mira: null,
  compara: null,
  soltada: false,
  luce: [],
};

/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. La luz no se hereda. */
function seguir(desde: Partial<Estado>, ...cambios: readonly Partial<Estado>[]): readonly Estado[] {
  let va: Estado = { ...REPOSO, leidos: 0, ...desde };
  return cambios.map((cambio) => {
    va = { ...va, luce: [], ...cambio };
    return va;
  });
}
const buscando = (palabra: string, ahora: Nodo = CINCO): Partial<Estado> => ({ palabra, ahora, antes: null });
const SIN_HACER = ['pareja', 'nodo', 'raiz'] as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'buscar-silla': seguir(
    buscando('silla'),
    { luce: ['maquina', 'palabra', 'grupo'] },
    { leidos: 1, luce: ['grupo/0'] },
    {
      mira: { en: 'ahora', rama: 10, cuenta: false },
      luce: ['grupo/0/numero', 'ahora/mira', 'ahora/bit/10'],
    },
    {
      mira: { en: 'ahora', rama: 10, cuenta: true },
      luce: ['ahora/regla', 'ahora/bit/2', 'ahora/hueco/1'],
    },
    { compara: 'silla', luce: ['palabra', 'pareja/silla', 'ahora/hueco/1/hilo'] },
  ),
  'buscar-taza': seguir(
    buscando('taza'),
    { leidos: 1, luce: ['palabra', 'grupo/0'] },
    {
      mira: { en: 'ahora', rama: 18, cuenta: true },
      luce: ['ahora/regla', 'ahora/bit/2', 'ahora/bit/10', 'ahora/bit/13', 'ahora/hueco/3'],
    },
    { leidos: 2, mira: null, luce: ['hijo/tabla', 'grupo/1'] },
    { mira: { en: 'hijo', rama: 11, cuenta: true }, luce: ['hijo/regla', 'hijo/bit/11', 'hijo/hueco/0'] },
    { compara: 'taza', luce: ['palabra', 'pareja/taza'] },
  ),
  'buscar-alfombra': seguir(
    buscando('alfombra'),
    { leidos: 1, luce: ['palabra', 'grupo/0'] },
    { mira: { en: 'ahora', rama: 12, cuenta: false }, luce: ['ahora/mira', 'ahora/bit/12'] },
  ),
  'buscar-pantalla': seguir(
    buscando('pantalla'),
    { leidos: 1, luce: ['palabra', 'grupo/0'] },
    {
      mira: { en: 'ahora', rama: 10, cuenta: true },
      luce: ['ahora/regla', 'ahora/bit/2', 'ahora/bit/10', 'ahora/hueco/1'],
    },
    { compara: 'silla', luce: ['palabra', 'pareja/silla'] },
  ),
  'buscar-mancha': seguir(
    buscando('mancha', TRES),
    {
      leidos: 1,
      mira: { en: 'ahora', rama: 18, cuenta: true },
      luce: ['grupo/0', 'ahora/bit/18', 'ahora/hueco/0'],
    },
    {
      leidos: 2,
      mira: { en: 'hijo', rama: 23, cuenta: true },
      luce: ['grupo/1', 'hijo/bit/23', 'hijo/hueco/1'],
    },
    {
      leidos: 3,
      mira: { en: 'nieto', rama: 9, cuenta: true },
      luce: ['grupo/2', 'nieto/bit/9', 'nieto/hueco/1'],
    },
    { compara: 'mancha', luce: ['palabra', 'pareja/mancha'] },
  ),
  'meter-taza': seguir(
    { palabra: 'taza', falta: SIN_HACER },
    {
      leidos: 1,
      mira: { en: 'antes', rama: 18, cuenta: true },
      luce: ['grupo/0', 'antes/bit/18', 'antes/hueco/3', 'pareja/mesa'],
    },
    { leidos: 2, mira: null, falta: ['raiz'], luce: ['grupo/1', 'hijo', 'pareja/taza', 'pareja/mesa'] },
    { falta: [], luce: ['ahora/hueco', 'ahora/tabla'] },
  ),
  'no-guardar-la-nueva': seguir(
    { palabra: 'taza', leidos: 2 },
    { luce: ['ahora/nombre', 'ahora/tabla', 'hijo/tabla', 'pareja/taza'] },
    { falta: SIN_HACER, luce: ['antes/nombre', 'antes/tabla'] },
  ),
  'meter-plato': seguir(
    { palabra: 'plato', ahora: con(['plato'], CUATRO), falta: SIN_HACER },
    {
      leidos: 1,
      mira: { en: 'antes', rama: 5, cuenta: false },
      luce: ['grupo/0', 'antes/mira', 'antes/bit/5'],
    },
    {
      falta: [],
      mira: { en: 'ahora', rama: 5, cuenta: true },
      luce: ['ahora/bit/5', 'ahora/hueco/1', 'pareja/plato'],
    },
  ),
  'cambiar-silla': seguir(
    { palabra: 'silla', ahora: pone(CUATRO, { clave: 'silla', vale: 6 }), falta: SIN_HACER },
    { leidos: 1, falta: ['raiz'], luce: ['pareja/silla/6'] },
    { falta: [], luce: ['ahora/hueco/1', 'pareja/silla/6'] },
    {
      mira: { en: 'antes', rama: 10, cuenta: true },
      luce: ['antes/bit/10', 'antes/hueco/1', 'pareja/silla/5'],
    },
  ),
  'poner-lo-mismo': seguir(
    { palabra: 'taza', antes: CINCO, ahora: CINCO, falta: ['raiz'] },
    { leidos: 2, compara: 'taza', luce: ['palabra', 'pareja/taza'] },
    { compara: null, falta: [], luce: ['ahora/nombre', 'antes/nombre'] },
  ),
  'quitar-taza': seguir(
    { palabra: 'taza', antes: CINCO, ahora: quita(CINCO, 'taza'), falta: SIN_HACER },
    { leidos: 2, luce: ['pareja/taza', 'hijo/hueco/0'] },
    { falta: [], luce: ['ahora/hueco/3', 'pareja/mesa'] },
    { soltada: true, luce: ['ahora/hueco/3', 'pareja/mesa'] },
  ),
  'arbol-vacio': seguir(
    { palabra: 'cama', antes: VACIO, ahora: con(['cama']), falta: SIN_HACER },
    { leidos: 1, mira: { en: 'antes', rama: 2, cuenta: false }, luce: ['antes/mira', 'antes/bit/2'] },
    { falta: [], mira: null, luce: ['ahora/bit/2', 'ahora/hueco/0', 'pareja/cama'] },
  ),
  'mismo-hash': seguir(
    buscando('descosido', IGUALES),
    { leidos: 7, luce: ['palabra', 'grupo'] },
    { palabra: 'limosnador', luce: ['palabra', 'grupo'] },
    { compara: 'descosido', luce: ['palabra', 'pareja/descosido'] },
    { compara: 'limosnador', luce: ['palabra', 'pareja/limosnador'] },
  ),
  'el-mismo-para-todas': seguir(
    { ...buscando('taza', POR_LA_SIETE), funcion: 'siempre 7' },
    { leidos: 1, luce: ['maquina', 'grupo/0'] },
    { compara: 'cama', luce: ['palabra', 'pareja/cama'] },
    { compara: 'taza', luce: ['palabra', 'pareja/taza'] },
  ),
  'diecisiete-ramas': seguir(
    {
      palabra: '16',
      funcion: 'hash',
      antes: DIECISEIS,
      ahora: DIECISIETE,
      falta: SIN_HACER,
    },
    {
      leidos: 1,
      mira: { en: 'antes', rama: 16, cuenta: false },
      luce: ['antes/mira', 'antes/bit/16', 'grupo/0'],
    },
    {
      mira: null,
      falta: [],
      completa: true,
      luce: ['completo/tabla', 'completo/hueco/16', 'completo/nodo/16', 'pareja/16'],
    },
  ),
  'volver-a-quince': seguir(
    { ...buscando('16', DIECISIETE), funcion: 'hash', leidos: 1, completa: true },
    { luce: ['completo/hueco/16', 'completo/nodo/16', 'pareja/16'] },
    { ahora: DIECISEIS, luce: ['completo/tabla'] },
    { palabra: '15', ahora: QUINCE, completa: false, luce: ['ahora/tabla'] },
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
