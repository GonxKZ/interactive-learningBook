/**
 * De qué es el vector y qué pide `total`. Con eso se averigua en qué línea se para el tipo y cómo acaba la llamada, y no
 * hay ninguna respuesta apuntada a mano. Los programas están en `ejemplos/conceptos`, y lo que dan con GCC y con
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
  /** Qué objetos cambia su `+`. Con esos no vale un `const`. */
  readonly cambia?: 'los dos' | 'la a';
  /** No se puede crear sin decir nada, que es lo primero que hace el cuerpo. */
  readonly pideAlgo?: true;
  /** Una vez creado no se le puede guardar otro valor, y el cuerpo guarda en `suma` lo que va saliendo. */
  readonly yaHecho?: true;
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
const BOTE: Tipo = {
  nombre: 'Bote',
  vector: 'botes',
  dentro: ['3 l', '4 l'],
  suma: 'Bote',
  cambia: 'los dos',
};
/** Su `+` solo vacía la de la izquierda, que en el cuerpo es `suma`. No sale en el dibujo. */
export const JARRA: Tipo = {
  nombre: 'Jarra',
  vector: 'jarras',
  dentro: ['3 l', '4 l'],
  suma: 'Jarra',
  cambia: 'la a',
  total: '7',
};
const BONO: Tipo = {
  nombre: 'Bono',
  vector: 'bonos',
  dentro: ['5 €', '20 €'],
  suma: 'Bono',
  yaHecho: true,
};
export const TIPOS = [INT, TEXTO, SHORT, PUNTERO, COMPRA, MEDIDA, BOTE, JARRA, BONO] as const;

/** Las líneas de `Sumable` que cambian de una situación a otra. */
export interface Pregunta {
  /** Los dos objetos imaginarios con los que se suma. */
  readonly objetos: readonly [a: 'T a' | 'T const& a', b: 'T b' | 'T const& b'];
  readonly resultado: 'same_as' | 'convertible_to';
  /** Si lleva además un `T{}`, para que el tipo se tenga que poder crear sin decir nada. */
  readonly crear?: true;
}
/** Lo que pide la plantilla: un concepto con sus líneas, uno que es `true`, o un `typename`, que no pide nada. */
export type Pide = Pregunta | 'true' | 'typename';

export const DEL_CAPITULO: Pregunta = { objetos: ['T a', 'T b'], resultado: 'same_as' };
export const CONVERTIBLE: Pregunta = { ...DEL_CAPITULO, resultado: 'convertible_to' };
/** Como en `suma = suma + uno`: la primera se puede cambiar, y la segunda, no. */
export const COMO_EL_CUERPO: Pregunta = { ...DEL_CAPITULO, objetos: ['T a', 'T const& b'] };
export const LOS_DOS_FIJOS: Pregunta = { ...DEL_CAPITULO, objetos: ['T const& a', 'T const& b'] };
export const CREAR: Pregunta = { ...DEL_CAPITULO, crear: true };
/** Las tres correcciones juntas: no pide de más, pregunta como el cuerpo y pide poder crear uno vacío. */
export const LAS_TRES: Pregunta = { ...COMO_EL_CUERPO, resultado: 'convertible_to', crear: true };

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
  'como-el-cuerpo': { tipo: BOTE, pide: COMO_EL_CUERPO },
  'no-se-puede-guardar': { tipo: BONO, pide: LAS_TRES },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;

/** Si el `+` de un tipo admite dos objetos así: los que cambia no pueden ser `const`. */
const losAdmite = ({ suma, cambia }: Tipo, [a, b]: Pregunta['objetos']): boolean =>
  suma !== null &&
  !(cambia !== undefined && a === 'T const& a') &&
  !(cambia === 'los dos' && b === 'T const& b');

/** Qué línea de la pregunta no se cumple. Se miran en el orden en que están escritas, y en la primera se para. */
export function noSeCumple(tipo: Tipo, pide: Pide) {
  const { suma, pideAlgo, nombre } = tipo;
  if (typeof pide === 'string') return null;
  if (!losAdmite(tipo, pide.objetos)) return 'suma';
  // Con los tipos que hay aquí, lo que sale de la suma siempre se puede convertir en `T`.
  if (pide.resultado === 'same_as' && suma !== nombre) return 'resultado';
  return pide.crear && pideAlgo ? 'crear' : null;
}

/** Qué línea del cuerpo no compila. En la segunda se suma y se guarda, y falla si una de las dos cosas no se puede. */
export function noCompila(tipo: Tipo) {
  if (tipo.pideAlgo) return 'crear';
  return tipo.yaHecho || !losAdmite(tipo, COMO_EL_CUERPO.objetos) ? 'suma' : null;
}

/** Lo que dice Clang de cada fallo, partido como cabe en el cartel. */
const SIN_FUNCION = ['no matching function', "for call to 'total'"] as const;
const SIN_SUMA = ['invalid operands', 'to binary expression'] as const;
const sinConstructor = (tipo: string) =>
  ['no matching constructor', 'for initialization of', `'${tipo}'`] as const;
const noSeGuarda = (tipo: string) => [`object of type '${tipo}'`, 'cannot be assigned'] as const;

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
  if (linea === 'crear') return { falla: linea, dice: sinConstructor(tipo.nombre) };
  return { falla: linea, dice: tipo.yaHecho ? noSeGuarda(tipo.nombre) : SIN_SUMA };
}
