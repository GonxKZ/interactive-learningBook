/**
 * Los seis casos que se pueden ver ocurrir en la lámina: qué fila está abierta y cuánta carga queda en cada celda en
 * cada paso.
 *
 * Los estados son los de la figura 4 de Kim y otros (2012), con 1,5 V de alimentación: la línea de bit parte de 0,75 V,
 * se aparta un poco al recibir la carga, va por el 90 % o el 10 % cuando ya se puede leer y llega a un extremo cuando
 * el condensador está otra vez lleno. Cuánto es «un poco» no lo dice ninguna fuente que tengamos. Se dibuja exagerado.
 */
import type { EstadoDeDram } from './solidos.ts';
import { CHIP_ABIERTO, enReposo, LADO, LETRA } from './solidos.ts';

/** Lo que marca un condensador lleno. */
export const LLENO = 236;
export const OTRA_FILA = LETRA.fila + 4;
export const FILA_DE_AL_LADO = LETRA.fila + 1;
/** La celda de la fila de al lado que pierde su dato en el último caso. Guardaba un 1. */
const LA_QUE_CAE = primeraLlena(FILA_DE_AL_LADO, LETRA.columna + 3);

/** Una fila en un instante. Todo va de 0 a 1. */
interface Instante {
  readonly fila: number;
  /** La tensión de la línea de palabra. */
  readonly abre: number;
  /** Cuánto se han apartado de la mitad las líneas de bit. */
  readonly bit: number;
  /** Lo que queda en los condensadores de esa fila que guardaban un 1, y lo que hay en los que guardaban un 0. */
  readonly unos: number;
  readonly ceros: number;
  /** Lo que les queda a los llenos de la fila de al lado, y a la celda que acaba cayendo. */
  readonly alLado: number;
  readonly laQueCae: number;
  /** La columna que se lee, si se lee alguna. */
  readonly columna?: number;
  /** Los chips que tienen un dato en las patas. */
  readonly salen?: readonly number[];
}

const cerrada: Instante = { fila: LETRA.fila, abre: 0, bit: 0, unos: 1, ceros: 0, alLado: 1, laQueCae: 1 };
const conduce: Instante = { ...cerrada, abre: 1 };
const reparte: Instante = { ...conduce, bit: 0.16, unos: 0.58, ceros: 0.42 };
const sePuedeLeer: Instante = { ...conduce, bit: 0.8, unos: 0.9, ceros: 0.1 };
const repuesta: Instante = { ...conduce, bit: 1 };
const seCierra: Instante = { ...cerrada, bit: 1 };
const otra = { fila: OTRA_FILA } as const;
/** La columna del bit que se sigue, y otra cualquiera de la misma fila. */
const [SUYA, OTRA_COLUMNA] = [4, 1];
const TODOS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Un estado por cada paso escrito del recorrido. */
export const CASOS = {
  subir: [
    cerrada,
    reparte,
    sePuedeLeer,
    repuesta,
    { ...repuesta, columna: SUYA },
    { ...repuesta, columna: SUYA, salen: [CHIP_ABIERTO] },
    { ...repuesta, columna: SUYA, salen: TODOS },
    // Han pasado los ocho viajes, y los cables quedan libres.
    repuesta,
  ],
  'leer-con-el-banco-cerrado': [
    cerrada,
    cerrada,
    cerrada,
    conduce,
    reparte,
    reparte,
    sePuedeLeer,
    { ...sePuedeLeer, columna: SUYA },
    { ...sePuedeLeer, bit: 0.95, unos: 0.97, ceros: 0.03, columna: SUYA, salen: TODOS },
    repuesta,
  ],
  'leer-de-la-fila-abierta': [
    repuesta,
    { ...repuesta, columna: OTRA_COLUMNA },
    { ...repuesta, columna: OTRA_COLUMNA, salen: TODOS },
  ],
  'conflicto-de-fila': [
    repuesta,
    seCierra,
    cerrada,
    { ...cerrada, ...otra },
    { ...sePuedeLeer, ...otra },
    { ...repuesta, ...otra, columna: SUYA, salen: TODOS },
  ],
  refrescar: [
    { ...cerrada, unos: 0.74 },
    { ...cerrada, unos: 0.74 },
    { ...cerrada, unos: 0.74 },
    { ...conduce, bit: 0.1, unos: 0.55, ceros: 0.45 },
    repuesta,
    cerrada,
  ],
  martillear: [
    { ...repuesta, alLado: 0.95, laQueCae: 0.9 },
    { ...repuesta, alLado: 0.88, laQueCae: 0.76 },
    { ...repuesta, alLado: 0.78, laQueCae: 0.6 },
    { ...repuesta, alLado: 0.7, laQueCae: 0.38 },
    // Al abrirla, lo que pasa de la mitad sube a 1 y lo que no llega baja a 0.
    { ...repuesta, fila: FILA_DE_AL_LADO, laQueCae: 0 },
  ],
} as const satisfies Readonly<Record<string, readonly Instante[]>>;

export type Caso = keyof typeof CASOS;

const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Entre dos pasos se va seguido. Si cambia la fila abierta, primero se cierra una y luego se abre la otra. */
function entre(a: Instante, b: Instante, t: number): Instante {
  if (a.fila !== b.fila) {
    const enMedio = { ...cerrada, alLado: a.alLado, laQueCae: a.laQueCae };
    return t < 0.5
      ? entre(a, { ...enMedio, fila: a.fila }, t * 2)
      : entre({ ...enMedio, fila: b.fila }, b, t * 2 - 1);
  }
  return {
    fila: a.fila,
    abre: mezcla(a.abre, b.abre, t),
    bit: mezcla(a.bit, b.bit, t),
    unos: mezcla(a.unos, b.unos, t),
    ceros: mezcla(a.ceros, b.ceros, t),
    alLado: mezcla(a.alLado, b.alLado, t),
    laQueCae: mezcla(a.laQueCae, b.laQueCae, t),
  };
}

const partida = enReposo();

/** Cómo está la memoria en un punto de un caso: 2,5 es a mitad de camino entre el tercer paso y el cuarto. */
export function estadoEn(caso: Caso, avance: number): EstadoDeDram {
  const pasos: readonly Instante[] = CASOS[caso];
  const paso = Math.min(pasos.length - 1, Math.max(0, Math.floor(avance)));
  const a = pasos[paso] ?? cerrada;
  const { fila, abre, bit, unos, ceros, alLado, laQueCae } = entre(
    a,
    pasos[paso + 1] ?? a,
    Math.max(0, avance - paso),
  );

  const carga = partida.carga.slice();
  const pintar = (cual: number, conUno: number, conCero: number): void => {
    for (let i = cual * LADO; i < (cual + 1) * LADO; i += 1) {
      carga[i] = Math.round((partida.carga[i] === 0 ? conCero : conUno) * LLENO);
    }
  };
  if (caso === 'martillear') {
    pintar(FILA_DE_AL_LADO, alLado, 0);
    carga[LA_QUE_CAE] = Math.round(laQueCae * LLENO);
  }
  if (fila !== FILA_DE_AL_LADO) pintar(fila, unos, ceros);
  // Un dato está en un cable o no está: no se reparte por el camino.
  const { columna, salen = [] } = avance - paso < 0.5 ? a : (pasos[paso + 1] ?? a);
  const chips = TODOS.map((chip) => (salen.includes(chip) ? 1 : 0));
  return { fila, abre, bit, carga, edicion: edicionDe(caso, avance), columna, chips };
}

/** Un número distinto para cada carga distinta, y el mismo cada vez que se vuelve al mismo sitio. */
const edicionDe = (caso: string, avance: number): number =>
  1000 * (2 + Object.keys(CASOS).indexOf(caso)) + Math.round(avance * 90);

function primeraLlena(fila: number, columna: number): number {
  const { carga } = enReposo();
  return carga.indexOf(LLENO, fila * LADO + columna);
}
