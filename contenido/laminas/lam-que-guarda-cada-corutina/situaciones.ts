/** Qué hay guardado en cada sitio en cada paso de cada recorrido, y por dónde va el programa en cada uno de los cuatro. */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/* ---- El programa ---- */

/** Dónde está parado: la vuelta que da `tabla` y la que da `cuenta`. */
export interface Parada {
  readonly fila: number;
  readonly i: number;
}
export const VUELTAS = { tabla: 2, cuenta: 3 } as const;
/** Las seis paradas, en el orden en que llegan. */
export const PARADAS: readonly Parada[] = Array.from({ length: VUELTAS.tabla }, (_, fila) =>
  Array.from({ length: VUELTAS.cuenta }, (_, i) => ({ fila, i })),
).flat();
const parada = (cual: number): Parada => {
  const una = PARADAS[cual];
  if (una === undefined) throw new RangeError(`El programa no para ${String(cual + 1)} veces`);
  return una;
};
const PRIMERA = parada(0);
/** La del papel, y la que viene detrás. */
const TERCERA = parada(2);
const CUARTA = parada(3);
const ULTIMA = parada(5);

/** El programa, en palabras: qué dice cada línea y cuánto se mete hacia dentro. */
export const PROGRAMA = {
  tabla: ['tabla', '  fila = 0, 1', '    cuenta'],
  cuenta: ['cuenta', '  i = 0, 1, 2', '    parar'],
} as const;
/** La línea por la que sigue cada una después de una parada, y la primera de `cuenta`. */
export const LINEA = { tabla: 3, cuenta: 6, empieza: 4 } as const;

/* ---- Lo que hay en cada sitio ---- */

/** Una función a medias, tal como está en una pila o dentro de un objeto. */
export interface Marco {
  readonly nombre: string;
  readonly variable?: string;
  /** Por dónde tiene que seguir. Mientras corre no está apuntado en ninguna parte. */
  readonly sigue?: string;
  /**
   * Un marco que no es de una función del programa, uno sobre el que ha escrito otra, o uno que sigue escrito y ya no es de
   * nadie.
   */
  readonly clase?: 'ajeno' | 'pisado' | 'libre';
  /** Los renglones que ocupa, si son más de uno. */
  readonly ocupa?: number;
}
const deTabla = ({ fila }: Parada): Marco => ({
  nombre: 'tabla',
  variable: `fila ${String(fila)}`,
  sigue: String(LINEA.tabla),
});
const deCuenta = ({ i }: Parada, corre = false): Marco => ({
  nombre: 'cuenta',
  variable: `i ${String(i)}`,
  ...(!corre && { sigue: String(LINEA.cuenta) }),
});
const losDos = (va: Parada, corre = false): readonly Marco[] => [deTabla(va), deCuenta(va, corre)];
const deNadie = (marcos: readonly Marco[]): readonly Marco[] =>
  marcos.map((marco) => ({ ...marco, clase: 'libre' }));

/** La de C, con su propia pila. */
interface ConPila {
  /** Si no se ha devuelto todavía. */
  readonly hay: boolean;
  readonly marcos: readonly Marco[];
  /** Los seis registros y la dirección. Mientras corre están en el procesador. */
  readonly registros: 'guardados' | 'de la primera vez' | null;
  /** Lo que hay en el sitio de `%rbx`, si importa. */
  readonly rbx: number | null;
  /** Los de `main`, en la pila del hilo. */
  readonly losDeMain: boolean;
  readonly senala: 'hilo' | 'suya';
  readonly tocadas: number;
  /** Lo que hay detrás de su última página, cuando hace falta verlo. */
  readonly detras: 'vecina' | 'pisada' | 'prohibida' | 'tocada' | null;
  /** Los mil bytes que ha pedido al montón, y si queda alguien que sepa dónde están. */
  readonly pedidos: 'suyos' | 'perdidos' | null;
}
/** La de Java, que lleva sus marcos de un sitio a otro. */
interface DeJava {
  readonly marcos: readonly Marco[];
  readonly estan: 'hilo' | 'objeto';
  readonly objeto: boolean;
  readonly anclada: boolean;
}
type Funcion = 'tabla' | 'cuenta';
/** La de Python: un objeto por función. */
interface DePython {
  readonly tabla: Marco | null;
  readonly cuenta: Marco | null;
  /** Cuál de los generadores de dentro es, porque `tabla` hace uno para cada fila. */
  readonly ejemplar: number;
  readonly delega: boolean;
  /** Las que están corriendo o esperan a la que corre, y por eso saben a quién tienen que volver. */
  readonly vuelven: readonly Funcion[];
  /** En cuál está saltando `GeneratorExit`. */
  readonly salta: Funcion | null;
}
/** La escrita a mano: cuatro números, y las llamadas que estén corriendo. */
interface AMano {
  readonly va: Parada;
  readonly estados: Readonly<Record<Funcion, number>>;
  readonly corren: readonly Funcion[];
  readonly borrador: boolean;
}
export type Manera = 'pila' | 'java' | 'python' | 'mano';

export interface Estado {
  readonly pila: ConPila;
  readonly java: DeJava;
  readonly python: DePython;
  readonly mano: AMano;
  /** Lo que hay debajo de `main` y no es de ninguna de las cuatro. */
  readonly debajoDeMain: readonly Marco[];
  /** Lo que queda escrito más allá de donde señala `%rsp`. */
  readonly masAlla: readonly Marco[];
  /** De cuál se ha llenado la página. En el papel están empezadas las cuatro, una encima de otra. */
  readonly llena: Manera | null;
  /** Lo que se enciende, por el principio de su nombre. */
  readonly luce: readonly string[];
}

const MIL_BYTES: Marco = { nombre: '1000 bytes', clase: 'ajeno' };
const enSuPila = (va: Parada): ConPila => ({
  hay: true,
  marcos: losDos(va),
  registros: 'guardados',
  rbx: null,
  losDeMain: false,
  senala: 'hilo',
  tocadas: 1,
  detras: null,
  pedidos: null,
});
const enSuObjeto = (va: Parada): DeJava => ({
  marcos: losDos(va),
  estan: 'objeto',
  objeto: true,
  anclada: false,
});
const enDosObjetos = (va: Parada): DePython => ({
  tabla: deTabla(va),
  cuenta: deCuenta(va),
  ejemplar: va.fila,
  delega: true,
  vuelven: [],
  salta: null,
});
const enSuStruct = (va: Parada): AMano => ({
  va,
  estados: { tabla: 1, cuenta: 1 },
  corren: [],
  borrador: false,
});
const LAS_DOS = ['tabla', 'cuenta'] as const;

const todasEn = (va: Parada): Estado => ({
  pila: enSuPila(va),
  java: enSuObjeto(va),
  python: enDosObjetos(va),
  mano: enSuStruct(va),
  debajoDeMain: [],
  masAlla: [],
  llena: null,
  luce: [],
});
export const REPOSO: Estado = todasEn(TERCERA);

/* ---- Los recorridos ---- */

interface Cambio {
  readonly pila?: Partial<ConPila>;
  readonly java?: Partial<DeJava>;
  readonly python?: Partial<DePython>;
  readonly mano?: Partial<AMano>;
  readonly debajoDeMain?: readonly Marco[];
  readonly masAlla?: readonly Marco[];
  readonly llena?: Manera;
  readonly luce: readonly string[];
}
/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. La luz no se hereda. */
function seguir(desde: Estado, ...cambios: readonly Cambio[]): readonly Estado[] {
  let va = desde;
  return cambios.map(({ pila, java, python, mano, ...lodemas }) => {
    va = {
      ...va,
      ...lodemas,
      pila: { ...va.pila, ...pila },
      java: { ...va.java, ...java },
      python: { ...va.python, ...python },
      mano: { ...va.mano, ...mano },
    };
    return va;
  });
}
/** Mientras corre la de C: la pila es la suya, y `main` ha dejado sus registros en la otra. */
const CORRE_LA_DE_C = { registros: null, losDeMain: true, senala: 'suya' } as const;
const SIN_ESTRENAR = { marcos: [], registros: null, tocadas: 0 } as const;
const HONDA: Marco = { nombre: 'baja', variable: '64 veces' };
/** Las líneas de estas dos no son del programa de la lámina, y la ficha va sin número. */
const deQsort = (corre: boolean): readonly Marco[] => [
  { nombre: 'qsort', clase: 'ajeno', sigue: '' },
  { nombre: 'compara', ...(!corre && { sigue: '' }) },
];
/** Una función cualquiera a la que llama `main`, que cae donde podrían estar las otras dos. */
const OTRA: Marco = { nombre: 'otra', clase: 'ajeno', ocupa: 2 };
/** Después de que otra función haya usado su sitio. */
const PISADOS: readonly Marco[] = [
  { nombre: 'tabla', variable: 'fila 7', sigue: '7', clase: 'pisado' },
  { nombre: 'cuenta', variable: 'i 7', sigue: '7', clase: 'pisado' },
];
/** Con `-O2`, ninguna de las dos variables está en su marco. */
const SIN_VARIABLES: readonly Marco[] = losDos(TERCERA).map(({ nombre, sigue }) => ({
  nombre,
  ...(sigue !== undefined && { sigue }),
}));
const DE_CPP: Marco = { nombre: 'C++', clase: 'ajeno' };
const SIN_EMPEZAR: Marco = { nombre: 'cuenta', sigue: String(LINEA.empieza) };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cuatro-paradas': [0, 1, 2, 3].map((cual) => ({
    ...todasEn(parada(cual)),
    luce: [
      ...(cual === 0 ? LAS_DOS : ['cuenta']).flatMap((una) => [
        `pila/${una}/variable`,
        `java/${una}/variable`,
        `python/${una}/variable`,
        `mano/${una}/variable`,
      ]),
      `programa/${String(LINEA.cuenta)}`,
    ],
  })),
  'sin-guardar': seguir(
    REPOSO,
    { debajoDeMain: losDos(TERCERA), luce: ['hilo/tabla', 'hilo/cuenta'] },
    { debajoDeMain: [], masAlla: deNadie(losDos(TERCERA)), luce: ['hilo/main', 'rsp'] },
    { debajoDeMain: [OTRA], masAlla: [], luce: ['hilo/otra'] },
    { debajoDeMain: PISADOS, luce: ['hilo/tabla', 'hilo/cuenta'] },
  ),
  'con-suerte': seguir(
    REPOSO,
    { masAlla: deNadie(losDos(TERCERA)), luce: ['hilo/main'] },
    { debajoDeMain: losDos(TERCERA, true), masAlla: [], luce: ['hilo/tabla', 'hilo/cuenta'] },
  ),
  'parar-en-c': seguir(
    REPOSO,
    {
      pila: { ...CORRE_LA_DE_C, marcos: losDos(TERCERA, true) },
      luce: ['pila/cuenta', 'pila/tabla'],
    },
    { pila: { marcos: losDos(TERCERA), registros: 'guardados' }, luce: ['registros', 'pila/cuenta/sigue'] },
    { pila: { senala: 'hilo' }, luce: ['rsp'] },
    { pila: { losDeMain: false }, luce: ['pila/tabla', 'pila/cuenta', 'registros'] },
  ),
  'seguir-en-c': seguir(
    REPOSO,
    { pila: { losDeMain: true }, luce: ['de-main'] },
    { pila: { senala: 'suya' }, luce: ['rsp'] },
    { pila: { registros: null, marcos: losDos(TERCERA, true) }, luce: ['pila/cuenta'] },
    { pila: enSuPila(CUARTA), luce: ['pila/tabla/variable', 'pila/cuenta/variable'] },
  ),
  'primera-vez': seguir(
    { ...REPOSO, pila: { ...REPOSO.pila, ...SIN_ESTRENAR } },
    { luce: ['pagina-suya'] },
    { pila: { registros: 'de la primera vez', tocadas: 1 }, luce: ['registros'] },
    { pila: { ...CORRE_LA_DE_C, marcos: losDos(PRIMERA, true) }, luce: ['pila/tabla', 'pila/cuenta'] },
  ),
  'dentro-de-qsort': seguir(
    REPOSO,
    { pila: { ...CORRE_LA_DE_C, marcos: deQsort(true) }, luce: ['pila/qsort', 'pila/compara'] },
    { pila: { ...enSuPila(TERCERA), marcos: deQsort(false) }, luce: ['pila/qsort', 'registros'] },
  ),
  optimizada: seguir(
    REPOSO,
    { pila: { marcos: SIN_VARIABLES }, luce: ['pila/tabla', 'pila/cuenta'] },
    { pila: { rbx: TERCERA.i + 1 }, luce: ['registros/rbx'] },
  ),
  'se-queda-corta': seguir(
    REPOSO,
    {
      pila: { ...CORRE_LA_DE_C, marcos: [HONDA], tocadas: 16, detras: 'vecina' },
      luce: ['pagina-suya', 'pila/baja'],
    },
    { pila: { detras: 'pisada' }, luce: ['detras'] },
  ),
  'pagina-prohibida': seguir(
    REPOSO,
    { pila: { detras: 'prohibida' }, luce: ['detras'] },
    { pila: { ...CORRE_LA_DE_C, marcos: [HONDA], tocadas: 16, detras: 'tocada' }, luce: ['detras'] },
  ),
  'parar-en-java': seguir(
    REPOSO,
    {
      java: { marcos: losDos(PRIMERA, true), estan: 'hilo', objeto: false },
      luce: ['java/tabla', 'java/cuenta'],
    },
    { java: enSuObjeto(PRIMERA), luce: ['java/tabla', 'java/cuenta'] },
    { debajoDeMain: [OTRA], luce: ['hilo/otra'] },
  ),
  'seguir-en-java': seguir(
    REPOSO,
    { java: { marcos: losDos(TERCERA, true), estan: 'hilo' }, luce: ['java/tabla', 'java/cuenta'] },
    { java: enSuObjeto(CUARTA), luce: ['java/tabla', 'java/cuenta'] },
  ),
  anclada: seguir(
    REPOSO,
    {
      java: { marcos: [deTabla(PRIMERA), DE_CPP, deCuenta(PRIMERA, true)], estan: 'hilo', objeto: false },
      luce: ['java/C++'],
    },
    { java: { anclada: true }, luce: ['java/anclada', 'java/C++'] },
  ),
  'soltar-en-java': seguir(
    REPOSO,
    { java: { marcos: deNadie(losDos(TERCERA)) }, luce: ['java/objeto'] },
    { java: { marcos: [], objeto: false }, luce: ['hilo/main'] },
  ),
  'parar-en-python': seguir(
    REPOSO,
    { python: { cuenta: deCuenta(TERCERA, true), vuelven: LAS_DOS }, luce: ['vuelve'] },
    { python: { cuenta: deCuenta(TERCERA), vuelven: ['tabla'] }, luce: ['python/cuenta', 'vuelve/tabla'] },
    { python: { vuelven: [] }, luce: ['python/tabla', 'python/cuenta'] },
  ),
  'seguir-en-python': seguir(
    REPOSO,
    { python: { cuenta: deCuenta(TERCERA, true), vuelven: LAS_DOS }, luce: ['vuelve'] },
    { python: { cuenta: null, delega: false, vuelven: ['tabla'] }, luce: ['python/tabla'] },
    { python: enDosObjetos(CUARTA), luce: ['python/tabla/variable', 'python/cuenta', 'delega'] },
  ),
  'sin-yield-from': seguir(
    REPOSO,
    {
      python: { tabla: null, cuenta: null, delega: false },
      debajoDeMain: [{ nombre: 'tabla', variable: 'fila 0' }],
      luce: ['hilo/tabla'],
    },
    { python: { cuenta: SIN_EMPEZAR }, luce: ['python/cuenta'] },
    {
      python: { ejemplar: 1 },
      debajoDeMain: [{ nombre: 'tabla', variable: 'fila 1' }],
      luce: ['hilo/tabla/variable', 'python/cuenta'],
    },
    { python: { cuenta: null }, debajoDeMain: [], luce: ['hilo/main'] },
  ),
  'soltar-en-python': seguir(
    REPOSO,
    { python: { salta: 'cuenta' }, luce: ['salta'] },
    { python: { cuenta: null, delega: false, salta: 'tabla' }, luce: ['salta'] },
    { python: { tabla: null, salta: null }, luce: ['hilo/main'] },
  ),
  'parar-a-mano': seguir(
    REPOSO,
    {
      mano: { va: PRIMERA, estados: { tabla: 0, cuenta: 0 }, corren: LAS_DOS },
      luce: ['mano/llama'],
    },
    { mano: { estados: { tabla: 0, cuenta: 1 }, corren: ['tabla'] }, luce: ['mano/cuenta/estado'] },
    { mano: { estados: { tabla: 1, cuenta: 1 }, corren: [] }, luce: ['mano/tabla/estado'] },
  ),
  'seguir-a-mano': seguir(
    REPOSO,
    { mano: { corren: LAS_DOS }, luce: ['mano/llama'] },
    { mano: enSuStruct(CUARTA), luce: ['mano/tabla/variable', 'mano/cuenta/variable'] },
  ),
  'sin-apuntar': seguir(
    REPOSO,
    { mano: { va: PRIMERA, estados: { tabla: 0, cuenta: 1 } }, luce: ['mano/tabla/estado'] },
    { mano: { estados: { tabla: 0, cuenta: 0 }, corren: LAS_DOS }, luce: ['mano/llama'] },
    {
      mano: { estados: { tabla: 0, cuenta: 1 }, corren: [] },
      luce: ['mano/tabla/variable', 'mano/cuenta/variable'],
    },
  ),
  acabada: seguir(
    REPOSO,
    { mano: enSuStruct(ULTIMA), luce: ['mano/tabla/variable', 'mano/cuenta/variable'] },
    {
      mano: { va: { fila: VUELTAS.tabla, i: VUELTAS.cuenta }, estados: { tabla: 2, cuenta: 2 } },
      luce: ['mano/tabla/estado', 'mano/cuenta/estado'],
    },
  ),
  'mil-bytes': seguir(
    REPOSO,
    { pila: { marcos: [...losDos(TERCERA), MIL_BYTES] }, luce: ['pila/1000 bytes'] },
    { mano: { corren: LAS_DOS, borrador: true }, luce: ['mano/llama', 'mano/borrador'] },
    { mano: { corren: [], borrador: false }, luce: ['mano/tabla', 'mano/cuenta'] },
  ),
  'soltar-en-c': seguir(
    REPOSO,
    { pila: { pedidos: 'suyos' }, luce: ['pedidos'] },
    { pila: { hay: false, marcos: [], registros: null, tocadas: 0, pedidos: 'perdidos' }, luce: ['pedidos'] },
  ),
  'cuantas-caben': seguir(
    REPOSO,
    { llena: 'pila', luce: ['llena'] },
    { llena: 'java', luce: ['llena', 'bytes/java'] },
    { llena: 'python', luce: ['llena', 'bytes/python'] },
    { llena: 'mano', luce: ['llena', 'bytes/mano'] },
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;
