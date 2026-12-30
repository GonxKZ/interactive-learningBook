/**
 * Qué claves hay, cuáles están ya colocadas por pisos y por dónde va la búsqueda en cada paso. Todo se calcula con las dos
 * funciones de `arboles-para-la-cache/eytzinger`: colocar es recorrer el árbol en orden, y buscar, pasar de k a 2k o a
 * 2k + 1 y quitar al final los unos y el cero.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Las que hay en la mesa si no se dice otra cosa, y las que caben en cuatro pisos. */
export const QUINCE = 15;
/** Una línea de caché son dieciséis casillas de 4 bytes. */
export const POR_LINEA = 16;

/** Los pares, desde el 2. */
export const clavesHasta = (cuantas: number): readonly number[] =>
  Array.from({ length: cuantas }, (_, sitio) => 2 * sitio + 2);
export const pisoDe = (casilla: number): number => Math.floor(Math.log2(Math.max(1, casilla)));

/** En qué orden se rellenan las casillas: antes de cada una, todo lo que cuelga a su izquierda. */
const seRellenan = (cuantas: number, casilla = 1): readonly number[] =>
  casilla > cuantas
    ? []
    : [...seRellenan(cuantas, 2 * casilla), casilla, ...seRellenan(cuantas, 2 * casilla + 1)];

/** Qué clave va a cada casilla. La 0 no se usa. */
export function porPisos(cuantas: number): readonly (number | null)[] {
  const casillas: (number | null)[] = Array.from({ length: cuantas + 1 }, () => null);
  seRellenan(cuantas).forEach((casilla, turno) => {
    casillas[casilla] = 2 * turno + 2;
  });
  return casillas;
}

/** Las casillas por las que pasa quien busca `x`. La última ya no existe, y por ella se sale. */
function caminoDe(x: number, cuantas: number): readonly number[] {
  const casillas = porPisos(cuantas);
  const pasa = [1];
  for (let k = 1; k <= cuantas; pasa.push(k)) k = 2 * k + ((casillas[k] ?? 0) < x ? 1 : 0);
  return pasa;
}

/** La ficha con lo que se busca: qué número lleva, en qué casilla está y de qué piso viene. */
export interface Busca {
  readonly x: number;
  readonly en: number;
  readonly piso: number;
}

export interface Estado {
  /** Cuántas claves hay. */
  readonly cuantas: number;
  /** Las que siguen en el array ordenado porque todavía no se han colocado. */
  readonly porColocar: readonly number[];
  readonly busca: Busca | null;
  /** Las casillas por las que ha pasado la búsqueda, con la última a la que ha llegado. */
  readonly camino: readonly number[];
  /** Las claves que ha mirado la misma búsqueda en el array ordenado. */
  readonly saltos: readonly number[];
  /** La línea de debajo: en qué casilla empieza y desde cuál se pide, si se pide. */
  readonly linea: { readonly desde: number; readonly pide: number | null };
  /** Si el color dice lo a menudo que se mira cada clave. */
  readonly calor: boolean;
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

export const REPOSO: Estado = {
  ...{ cuantas: QUINCE, porColocar: [], busca: null, camino: [], saltos: [], calor: false, luces: [] },
  linea: { desde: POR_LINEA, pide: null },
};

const fichas = (...claves: readonly number[]): readonly string[] =>
  claves.map((clave) => `ficha-${String(clave)}`);
const enSusCasillas = (casillas: readonly number[], cuantas = QUINCE): readonly string[] =>
  casillas.flatMap((casilla) => fichas(porPisos(cuantas)[casilla] ?? 0));
const delPiso = (piso: number): readonly number[] =>
  Array.from({ length: 2 ** piso }, (_, lugar) => 2 ** piso + lugar);

/** Se han colocado los `pisos` primeros, y se enciende el último de ellos. */
const conLosPisos = (pisos: number): Estado => ({
  ...REPOSO,
  porColocar: porPisos(QUINCE).flatMap((clave, casilla) =>
    clave !== null && pisoDe(casilla) >= pisos ? [clave] : [],
  ),
  luces: enSusCasillas(delPiso(pisos - 1)),
});
/** Se han colocado las `turno` primeras claves, y se encienden las que han entrado después de `antes`. */
const conLasClaves = (turno: number, antes: number): Estado => ({
  ...{ ...REPOSO, porColocar: clavesHasta(QUINCE).slice(turno) },
  luces: fichas(...clavesHasta(QUINCE).slice(antes, turno)),
});
/** Quien busca `x` ha mirado `pasos` claves. Se enciende la última, y la ficha está ya donde toca ir después. */
function buscando(x: number, pasos: number, cuantas = QUINCE): Estado {
  const camino = caminoDe(x, cuantas).slice(0, pasos + 1);
  const mirada = camino[pasos - 1] ?? 1;
  return {
    ...{ ...REPOSO, cuantas, camino },
    busca: { x, en: camino.at(-1) ?? 1, piso: pisoDe(mirada) },
    luces: ['busca', ...enSusCasillas([mirada], cuantas)],
  };
}
/** Todos los pasos de una búsqueda, desde que se empieza hasta que se sale por abajo y contesta la casilla `en`. */
const laBusqueda = (x: number, en: number): readonly Estado[] => {
  const pasos = Array.from({ length: caminoDe(x, QUINCE).length }, (_, cuantos) => buscando(x, cuantos));
  const sale = pasos.at(-1) ?? REPOSO;
  const luces = ['busca', ...(en === 0 ? ['casilla-0'] : enSusCasillas([en]))];
  return [...pasos, { ...sale, busca: { x, en, piso: pisoDe(en) }, luces }];
};
/** Lo mismo en el array ordenado: se miran las mismas claves, y están en otros sitios. */
const enElOrdenado = (x: number, pasos: number): Estado => {
  const saltos = caminoDe(x, QUINCE)
    .slice(0, pasos)
    .map((casilla) => porPisos(QUINCE)[casilla] ?? 0);
  return { ...REPOSO, saltos, luces: saltos.map((clave) => `en-orden-${String(clave)}`) };
};
/** Estando en la casilla a la que ha llegado, se pide la línea de cuatro pisos más abajo. */
const pidiendo = (x: number, pasos: number): Estado => {
  const antes = buscando(x, pasos);
  const pide = antes.camino.at(-1) ?? 1;
  return { ...antes, linea: { desde: POR_LINEA * pide, pide }, luces: [...antes.luces, 'linea', 'pide'] };
};
const deLaLinea = (casillas: readonly number[], desde: number): readonly string[] =>
  casillas.map((casilla) => `de-la-linea-${String(casilla - desde)}`);

/** El array empieza 16 bytes después de donde empieza una línea, así que cada línea coge las cuatro casillas de antes. */
const CORRIDA = POR_LINEA - 4;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  colocar: [
    { ...REPOSO, porColocar: clavesHasta(QUINCE), luces: fichas(16) },
    ...[1, 2, 3, 4].map(conLosPisos),
  ],
  'como-lo-llena': [
    conLasClaves(1, 0),
    conLasClaves(3, 1),
    conLasClaves(4, 3),
    conLasClaves(8, 7),
    conLasClaves(QUINCE, 8),
  ],
  buscar: laBusqueda(13, 11),
  'buscar-el-12': laBusqueda(12, 5),
  'buscar-el-31': laBusqueda(31, 0),
  'en-el-ordenado': [1, 2, 3, 4].map((pasos) => enElOrdenado(13, pasos)),
  'las-que-mas-se-miran': [
    { ...REPOSO, porColocar: clavesHasta(QUINCE), calor: true },
    { ...REPOSO, calor: true },
  ],
  'diez-claves': [
    { ...REPOSO, luces: enSusCasillas(delPiso(3)) },
    { ...REPOSO, cuantas: 10, luces: enSusCasillas([1, 8, 9, 10], 10) },
    buscando(17, 3, 10),
    buscando(9, 4, 10),
  ],
  'meter-una': [
    { ...REPOSO, cuantas: 10 },
    { ...REPOSO, cuantas: 11, luces: enSusCasillas([1, 3, 6, 7, 11], 11) },
  ],
  'pedir-la-linea': [
    pidiendo(13, 0),
    pidiendo(13, 1),
    pidiendo(13, 2),
    { ...buscando(13, 4), luces: ['busca', 'linea', ...deLaLinea([22], POR_LINEA)] },
  ],
  'mal-alineado': [
    { ...pidiendo(29, 0), linea: { desde: CORRIDA, pide: 1 } },
    {
      ...buscando(29, 4),
      linea: { desde: CORRIDA + POR_LINEA, pide: null },
      luces: ['busca', 'linea', ...deLaLinea([30], CORRIDA + POR_LINEA)],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
