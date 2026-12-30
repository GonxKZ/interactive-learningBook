/**
 * Qué se llama en cada situación, cómo es la plantilla y dónde está el fallo, si lo hay. Todas parten del mismo programa
 * y cambian una cosa. Están en `ejemplos/traits-y-sfinae/sfinae/situaciones.cpp`, compiladas con GCC y con Clang, y a
 * quién se llama se deduce de dónde está el fallo, con `comoAcaba`.
 */

/** Las dos llamadas que se ven a la vez: `medir` atrás y `envolver` delante. */
export type Carril = 'medir' | 'envolver';

/** Un trozo de código. Si lleva un hueco para el tipo, lo que va antes y lo que va detrás. */
export type Escrito = string | readonly [antes: string, despues: string];

export type Parte = 'sustituye/plantilla' | 'sustituye/fuera' | 'sustituye/parametros';

/** Un renglón de la declaración. Se rellenan de arriba abajo, en el orden en que están escritos. */
export interface Renglon {
  readonly parte: Parte;
  readonly dice: Escrito;
  /** En qué se queda cuando el tipo sí tiene lo que se le pide. */
  readonly queda?: { readonly tipo: string; readonly dice: Escrito };
}

/** Dónde se falla al poner el tipo. */
export type Lugar =
  'al deducir' | 'en la declaración' | 'en un valor por defecto' | 'en el cuerpo' | 'en otra plantilla';

/** Los fallos que solo retiran a la plantilla. Los demás paran la compilación. */
export const SE_PERDONA: Readonly<Record<Lugar, boolean>> = {
  'al deducir': true,
  'en la declaración': true,
  'en un valor por defecto': false,
  'en el cuerpo': false,
  'en otra plantilla': false,
};

export interface Fallo {
  readonly donde: Lugar;
  /** El renglón de la declaración en el que está, contando desde 0. */
  readonly renglon?: number;
  /** Lo que se lee en la ficha, en uno o dos renglones. */
  readonly dice: readonly string[];
}

/** La otra plantilla, la que hay que rellenar para saber qué es `Envoltorio<T>::tipo`. */
export interface Caja {
  readonly nombre: string;
  /** Lo que pide y lo que sale de la cuenta, o nada si está vacía. */
  readonly pide: readonly [escrito: string, cuenta: string] | null;
}

export interface Situacion {
  readonly carril: Carril;
  readonly llamada: string;
  /** Lo que dicen los argumentos que es `T`. Son dos si no se ponen de acuerdo. */
  readonly tipos: readonly [string, string?];
  readonly declaracion: readonly Renglon[];
  readonly cuerpo: Escrito;
  readonly fallo?: Fallo;
  /** La otra función que se llama igual, si la hay. */
  readonly otra: string | null;
  readonly caja?: Caja;
}

const LISTA: Renglon = { parte: 'sustituye/plantilla', dice: 'template <typename T>' };
const VACIO: Renglon = { parte: 'sustituye/fuera', dice: 'void' };
const UNA_T: Renglon = { parte: 'sustituye/parametros', dice: ['', ' const&'] };
const SU_VALOR: Renglon = { parte: 'sustituye/parametros', dice: ['', '::value_type const*'] };
const POR_DEFECTO: Renglon = { parte: 'sustituye/parametros', dice: ['int = ', '::cuantos'] };
const SALUDA = 'println("la plantilla");';
const NO_LO_TIENE = ['un int no', 'lo tiene'] as const;

const CON_UN_SIETE = {
  carril: 'medir',
  llamada: 'medir(7)',
  tipos: ['int'],
  declaracion: [LISTA, VACIO, UNA_T, SU_VALOR],
  cuerpo: SALUDA,
  fallo: { donde: 'en la declaración', renglon: 3, dice: NO_LO_TIENE },
  otra: 'medir(...)',
} as const satisfies Situacion;

const ENVOLTORIO: Renglon = { parte: 'sustituye/fuera', dice: ['Envoltorio<', '>::tipo'] };
const UNA_X: Renglon = { parte: 'sustituye/parametros', dice: ['', ' x'] };

const MAS_ADENTRO = {
  carril: 'envolver',
  llamada: 'envolver(7)',
  tipos: ['int'],
  declaracion: [LISTA, ENVOLTORIO, UNA_X],
  cuerpo: 'return x;',
  fallo: { donde: 'en otra plantilla', renglon: 1, dice: ['4 no llega a 8'] },
  otra: 'envolver(...)',
  caja: { nombre: 'Envoltorio<int>', pide: ['sizeof(int) >= 8', '4 >= 8, falso'] },
} as const satisfies Situacion;

export const SITUACIONES = {
  'un-siete': CON_UN_SIETE,
  'un-vector': {
    carril: 'medir',
    llamada: 'medir(notas)',
    tipos: ['vector<int>'],
    declaracion: [LISTA, VACIO, UNA_T, { ...SU_VALOR, queda: { tipo: 'int', dice: ['', ' const*'] } }],
    cuerpo: SALUDA,
    otra: 'medir(...)',
  },
  'dos-tipos': {
    ...CON_UN_SIETE,
    llamada: 'medir(7, 2.5)',
    tipos: ['int', 'double'],
    declaracion: [
      LISTA,
      VACIO,
      { parte: 'sustituye/parametros', dice: ['', ''] },
      { parte: 'sustituye/parametros', dice: ['', ''] },
    ],
    fallo: { donde: 'al deducir', dice: ['dos tipos', 'para una T'] },
  },
  'en-la-lista': {
    ...CON_UN_SIETE,
    declaracion: [
      { parte: 'sustituye/plantilla', dice: 'template <typename T,' },
      { parte: 'sustituye/plantilla', dice: ['', '::value_type = 0>'] },
      VACIO,
      UNA_T,
    ],
    fallo: { donde: 'en la declaración', renglon: 1, dice: NO_LO_TIENE },
  },
  'en-lo-que-devuelve': {
    ...CON_UN_SIETE,
    declaracion: [LISTA, { parte: 'sustituye/fuera', dice: ['', '::value_type'] }, UNA_T],
    cuerpo: 'return {};',
    fallo: { donde: 'en la declaración', renglon: 1, dice: NO_LO_TIENE },
  },
  'una-expresion': {
    ...CON_UN_SIETE,
    declaracion: [LISTA, { parte: 'sustituye/fuera', dice: ['decltype(', '().size())'] }, UNA_T],
    cuerpo: 'return 0;',
    fallo: { donde: 'en la declaración', renglon: 1, dice: ['un int no', 'tiene size'] },
  },
  privado: {
    ...CON_UN_SIETE,
    llamada: 'medir(hucha)',
    tipos: ['Hucha'],
    fallo: { donde: 'en la declaración', renglon: 3, dice: ['existe, y', 'es privado'] },
  },
  'sin-otra': { ...CON_UN_SIETE, otra: null },
  'en-el-cuerpo': {
    ...CON_UN_SIETE,
    declaracion: [LISTA, VACIO, UNA_T],
    cuerpo: ['', '::value_type uno{};'],
    fallo: { donde: 'en el cuerpo', dice: NO_LO_TIENE },
  },
  'en-el-valor-por-defecto': {
    ...CON_UN_SIETE,
    declaracion: [LISTA, VACIO, UNA_T, POR_DEFECTO],
    fallo: { donde: 'en un valor por defecto', renglon: 3, dice: NO_LO_TIENE },
  },
  'con-el-segundo': {
    carril: 'medir',
    llamada: 'medir(7, 3)',
    tipos: ['int'],
    declaracion: [LISTA, VACIO, UNA_T, POR_DEFECTO],
    cuerpo: SALUDA,
    otra: 'medir(...)',
  },
  'uno-de-mas-adentro': MAS_ADENTRO,
  'de-ocho-bytes': {
    carril: 'envolver',
    llamada: 'envolver(7.0)',
    tipos: ['double'],
    declaracion: [LISTA, { ...ENVOLTORIO, queda: { tipo: 'double', dice: ['', ''] } }, UNA_X],
    cuerpo: 'return x;',
    otra: 'envolver(...)',
    caja: { nombre: 'Envoltorio<double>', pide: ['sizeof(double) >= 8', '8 >= 8, cierto'] },
  },
  'la-caja-vacia': {
    ...MAS_ADENTRO,
    fallo: { donde: 'en la declaración', renglon: 1, dice: ['no tiene tipo'] },
    caja: { nombre: 'Envoltorio<int>', pide: null },
  },
  'la-condicion-antes': {
    ...MAS_ADENTRO,
    declaracion: [
      LISTA,
      { parte: 'sustituye/plantilla', dice: ['requires(sizeof(', ') >= 8)'] },
      ENVOLTORIO,
      UNA_X,
    ],
    fallo: { donde: 'en la declaración', renglon: 1, dice: ['4 no llega a 8'] },
  },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;

/** A quién se acaba llamando, según dónde esté el fallo y si hay otra que sirva. */
export function comoAcaba({ fallo, otra }: Situacion): 'la plantilla' | 'la otra' | 'no compila' {
  if (fallo === undefined) return 'la plantilla';
  return SE_PERDONA[fallo.donde] && otra !== null ? 'la otra' : 'no compila';
}
