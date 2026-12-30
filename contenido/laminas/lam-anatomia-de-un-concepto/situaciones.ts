/**
 * De qué es el vector y qué pide `total`. Con eso se averigua en qué línea se para el tipo y cómo acaba la llamada, y no
 * hay ninguna respuesta apuntada a mano. Los programas están en `ejemplos/conceptos/entrada`, y lo que dan con GCC y con
 * Clang se compara con lo que sale de aquí en `pruebas/laminas/lam-anatomia-de-un-concepto.prueba.ts`.
 */

/** Lo que hay que saber de un tipo para contestar por él. */
export interface Tipo {
  readonly nombre: string;
  /** Cómo se llama el vector en el programa, y lo que lleva dentro. */
  readonly vector: string;
  readonly dentro: readonly string[];
  /** De qué tipo es lo que sale al sumar dos, o nada si para ellos no hay ningún `+`. */
  readonly suma: string | null;
  /** Su `+` cambia lo que suma, así que no admite objetos que no se puedan tocar. */
  readonly cambia?: true;
  /** No se puede crear sin decir nada, que es lo primero que hace el cuerpo. */
  readonly pideAlgo?: true;
  /** Lo que escribe el programa si se llega al final. */
  readonly total?: string;
}

const COMPRA: Tipo = { nombre: 'Compra', vector: 'compras', dentro: ['5 €', '20 €'], suma: null };
const INT: Tipo = {
  nombre: 'int',
  vector: 'precios',
  dentro: ['5', '20', '12'],
  suma: 'int',
  total: '37',
};
const TEXTO: Tipo = {
  nombre: 'string',
  vector: 'nombres',
  dentro: ['"Ana"', '"Luis"'],
  suma: 'string',
  total: 'AnaLuis',
};
const PUNTERO: Tipo = { nombre: 'int*', vector: 'punteros', dentro: ['&a', '&b'], suma: null };
const SHORT: Tipo = { ...INT, nombre: 'short', vector: 'cortos' };
const MEDIDA: Tipo = {
  nombre: 'Medida',
  vector: 'medidas',
  dentro: ['170 cm', '15 cm'],
  suma: 'Medida',
  pideAlgo: true,
};
const BOTE: Tipo = { nombre: 'Bote', vector: 'botes', dentro: ['3 l', '4 l'], suma: 'Bote', cambia: true };
export const TIPOS = [INT, TEXTO, SHORT, PUNTERO, COMPRA, MEDIDA, BOTE] as const;

/** Las líneas de `Sumable` que cambian de una situación a otra. */
export interface Pregunta {
  readonly objetos: 'T' | 'T const&';
  readonly resultado: 'same_as' | 'convertible_to';
  /** Si lleva además un `T{}`, para que el tipo se tenga que poder crear sin decir nada. */
  readonly crear?: true;
}
/** Lo que pide la plantilla: un concepto con sus líneas, uno que es `true`, o un `typename`, que no pide nada. */
export type Pide = Pregunta | 'true' | 'typename';

export const DEL_CAPITULO: Pregunta = { objetos: 'T', resultado: 'same_as' };
export const CONVERTIBLE: Pregunta = { ...DEL_CAPITULO, resultado: 'convertible_to' };
export const FIJOS: Pregunta = { ...DEL_CAPITULO, objetos: 'T const&' };
export const CREAR: Pregunta = { ...DEL_CAPITULO, crear: true };

export interface Situacion {
  readonly tipo: Tipo;
  readonly pide: Pide;
  /** Si hay otra `total`, que no pide nada. */
  readonly otra?: true;
}

export const SITUACIONES = {
  'preguntar-por-compra': { tipo: COMPRA, pide: DEL_CAPITULO },
  'preguntar-por-int': { tipo: INT, pide: DEL_CAPITULO },
  'dos-nombres': { tipo: TEXTO, pide: DEL_CAPITULO },
  'dos-punteros': { tipo: PUNTERO, pide: DEL_CAPITULO },
  'un-short': { tipo: SHORT, pide: DEL_CAPITULO },
  'con-convertible': { tipo: SHORT, pide: CONVERTIBLE },
  'sin-concepto': { tipo: COMPRA, pide: 'typename' },
  'no-pide-nada': { tipo: COMPRA, pide: 'true' },
  'hay-otra': { tipo: COMPRA, pide: DEL_CAPITULO, otra: true },
  'no-se-puede-crear': { tipo: MEDIDA, pide: DEL_CAPITULO },
  'pedir-que-se-cree': { tipo: MEDIDA, pide: CREAR },
  'hay-que-cambiarlos': { tipo: BOTE, pide: DEL_CAPITULO },
  'objetos-fijos': { tipo: BOTE, pide: FIJOS },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;

/** Qué línea de la pregunta no se cumple. Se miran en el orden en que están escritas, y en la primera se para. */
export function noSeCumple({ suma, cambia, pideAlgo, nombre }: Tipo, pide: Pide) {
  if (typeof pide === 'string') return null;
  if (suma === null || (cambia && pide.objetos === 'T const&')) return 'suma';
  // Con los tipos que hay aquí, lo que sale de la suma siempre se puede convertir en `T`.
  if (pide.resultado === 'same_as' && suma !== nombre) return 'resultado';
  return pide.crear && pideAlgo ? 'crear' : null;
}

/** Qué línea del cuerpo no compila. `uno` es un `T const&`, así que no se puede cambiar. */
export function noCompila({ suma, cambia, pideAlgo }: Tipo) {
  if (pideAlgo) return 'crear';
  return suma === null || cambia ? 'suma' : null;
}

/** Lo que dice Clang de cada fallo, partido como cabe en el cartel. */
const SIN_FUNCION = ['no matching function', "for call to 'total'"] as const;
const SIN_SUMA = ['invalid operands', 'to binary expression'] as const;
const sinConstructor = (tipo: string) =>
  ['no matching constructor', 'for initialization of', `'${tipo}'`] as const;

export type Final =
  | { readonly escribe: string }
  | { readonly falla: 'la llamada' | 'crear' | 'suma'; readonly dice: readonly string[] };

export function comoAcaba({ tipo, pide, otra }: Situacion): Final {
  if (noSeCumple(tipo, pide) !== null)
    return otra
      ? { escribe: `${String(tipo.dentro.length)} cosas que no se suman` }
      : { falla: 'la llamada', dice: SIN_FUNCION };
  const linea = noCompila(tipo);
  if (linea === null) return { escribe: tipo.total ?? '' };
  return { falla: linea, dice: linea === 'crear' ? sinConstructor(tipo.nombre) : SIN_SUMA };
}
