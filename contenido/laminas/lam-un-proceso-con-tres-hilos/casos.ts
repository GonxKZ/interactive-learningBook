/**
 * Qué pasa en cada caso, paso a paso, en los tres hilos de `cuenta` y en lo que usan entre todos.
 *
 * Un caso es una lista de cambios, y lo que un paso no dice sigue como estaba. Aquí no hay medidas ni materiales: eso está
 * en `montaje.ts`, que dibuja cualquiera de estos estados.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';

export type Quien = 'a' | 'b' | 'main';
/** Los dos procesadores se llaman como el hilo que tienen de partida. */
export type Procesador = 'a' | 'b';

/** De un programa se ven dos funciones, con el nombre de cada una y sus renglones. */
interface Funcion {
  readonly nombre: string;
  readonly renglones: readonly string[];
}
const SUMA: Funcion = { nombre: 'suma', renglones: ['cargar', 'sumar', 'guardar', 'i + 1'] };
const NINGUNA: Funcion = { nombre: '', renglones: [] };
export const PROGRAMAS = {
  cuenta: [SUMA, { nombre: 'main', renglones: ['crear', 'join A', 'join B', 'printf'] }],
  'sin-join': [SUMA, { nombre: 'main', renglones: ['crear', 'return'] }],
  'que-se-va': [SUMA, { nombre: 'main', renglones: ['crear', 'irse'] }],
  'que-vuelve-a-crear': [SUMA, { nombre: 'main', renglones: ['join A', 'crear C', 'leer *p', '…'] }],
  'que-lee': [SUMA, { nombre: 'lee', renglones: ['read', '…'] }],
  'que-abre': [
    { nombre: 'abre', renglones: ['open uno', 'f = 3', 'close f', 'open dos'] },
    { nombre: 'escribe', renglones: ['esperar', 'write f'] },
  ],
  'que-falla': [
    { nombre: 'busca', renglones: ['open nada', 'errno', '…'] },
    { nombre: 'escribe', renglones: ['write 7', '…'] },
  ],
  'que-se-mueve': [
    { nombre: 'abre', renglones: ['open datos', '…'] },
    { nombre: 'mueve', renglones: ['chdir', '…'] },
  ],
  'que-apunta': [
    { nombre: 'suma', renglones: ['p = &i', 'cargar', 'sumar', 'guardar'] },
    { nombre: 'pisa', renglones: ['*p = 0', '…'] },
  ],
  baja: [{ nombre: 'baja', renglones: ['baja', '…'] }, SUMA],
  grande: [{ nombre: 'grande', renglones: ['v[65536]', 'v[0] = 1', '…'] }, SUMA],
  'que-se-cambia': [SUMA, { nombre: 'cambia', renglones: ['execve'] }],
  pwd: [NINGUNA, { nombre: 'main', renglones: ['getcwd', 'puts', 'return'] }],
  'que-se-copia': [{ nombre: 'suma', renglones: ['fork', 'cargar', 'sumar', 'guardar'] }, SUMA],
} as const satisfies Readonly<Record<string, readonly [izquierda: Funcion, derecha: Funcion]>>;
export type Programa = keyof typeof PROGRAMAS;

/** Una llamada a medias, y lo que guarda con su nombre, si se enseña algo de ella. */
export interface Marco {
  readonly nombre: string;
  readonly guarda?: readonly [nombre: string, vale: string];
}
/** Lo que puede tener un hilo, que no nace ni se acaba todo a la vez. */
export type Parte = 'ficha' | 'pila' | 'guarda' | 'propio';

export interface Hilo {
  readonly nombre: string;
  readonly numero: string;
  readonly estado: string;
  /** La señal que no quiere recibir, y la que le han dado. */
  readonly bloquea: string;
  readonly senal: string;
  /** Dónde están sus registros: en uno de los dos procesadores, o guardados. Quien se ha acabado no tiene. */
  readonly registros: Procesador | 'ficha' | 'nada';
  /** El nombre de lo que viene ahora. */
  readonly siguiente: string;
  readonly eax: string;
  /** Si lo de `eax` ha salido del contador. */
  readonly delContador: boolean;
  /** Las llamadas a medias, de la primera a la última. */
  readonly marcos: readonly Marco[];
  /** Si la pila ha llegado hasta su final. */
  readonly llena: boolean;
  /** De quién es la pila en la que está. La suya, salvo que `execve` le dé otra. */
  readonly pilaDe: Quien;
  readonly errno: string;
  /** La casilla que mira quien lo espera: vale 0 cuando se ha acabado. */
  readonly vivo: string;
  readonly tiene: Readonly<Record<Parte, boolean>>;
}

export type Filas = readonly [string, string, string, string];
/** Adónde va o de dónde viene lo que un procesador lee o escribe en un paso. */
export type Sitio = 'global' | 'i' | 'fila-3';

export interface Estado {
  readonly programa: Programa;
  /** Si el proceso tiene memoria. Se le quita al acabar. */
  readonly memoria: boolean;
  /** La variable que usan los dos. */
  readonly global: { readonly nombre: string; readonly valor: string } | null;
  /** Dónde guarda alguien la dirección de la `i` de A, si la guarda. */
  readonly puntero: boolean;
  readonly a: Hilo;
  readonly b: Hilo;
  readonly main: Hilo;
  /** Los procesadores que hay. */
  readonly procesadores: 1 | 2;
  /** Cuál de los dos está con un programa del que no se ve nada. */
  readonly conOtro: Procesador | null;
  /** Dónde están los registros de `hola`, y si el procesador de A usa sus tablas. */
  readonly hola: 'fuera' | 'ficha' | 'procesador';
  readonly tablas: 'suyas' | 'de-hola';
  readonly acceso: { readonly de: Procesador; readonly hacia: Sitio } | null;
  /** El vector que empieza en la pila de A y acaba en la de B, y si se ha escrito en su primera casilla. */
  readonly vector: 'no-hay' | 'sin-escribir' | 'escrito';
  /** Si A ha tropezado con la página prohibida. */
  readonly choca: boolean;
  readonly numero: string;
  readonly filas: Filas;
  readonly carpeta: string;
  readonly busca: string;
  readonly manejador: boolean;
  readonly pendiente: string;
  readonly recorrido: string | null;
  readonly paso: number;
}

/* ---- De partida ---- */

const enSuma = (i: number): Marco => ({ nombre: 'suma', guarda: ['i', String(i)] });
const suma = (i: number): Pick<Hilo, 'marcos'> => ({ marcos: [enSuma(i)] });
const llamadas = (...nombres: readonly string[]): Pick<Hilo, 'marcos'> => ({
  marcos: nombres.map((nombre) => ({ nombre })),
});
const contador = (vale: number): Pick<Estado, 'global'> => ({
  global: { nombre: 'contador', valor: String(vale) },
});

const TODO = { ficha: true, pila: true, guarda: true, propio: true } as const;
const NADA = { ficha: false, pila: false, guarda: false, propio: false } as const;
/** Lo que queda en la memoria de quien ya no existe para el núcleo. */
const SIN_FICHA = { ...TODO, ficha: false } as const;

const A: Hilo = {
  nombre: 'A',
  numero: '9',
  estado: 'corre',
  bloquea: '',
  senal: '',
  registros: 'a',
  siguiente: 'sumar',
  eax: '41',
  delContador: true,
  ...suma(20),
  llena: false,
  pilaDe: 'a',
  errno: '0',
  vivo: '2',
  tiene: TODO,
};

/** `futex` es la llamada 202. Con ese número en `eax` se durmió `main`. */
const DORMIDO_EN_JOIN = {
  registros: 'ficha',
  estado: 'espera',
  eax: '202',
  delContador: false,
  ...llamadas('main', 'join'),
} as const satisfies Partial<Hilo>;

/** A y B han leído el contador, y ninguno ha guardado todavía. */
export const REPOSO: Estado = {
  programa: 'cuenta',
  memoria: true,
  ...contador(41),
  puntero: false,
  a: A,
  b: { ...A, nombre: 'B', numero: '10', registros: 'b', ...suma(21), pilaDe: 'b' },
  main: {
    ...A,
    ...DORMIDO_EN_JOIN,
    nombre: 'main',
    numero: '8',
    siguiente: 'join A',
    delContador: false,
    pilaDe: 'main',
    vivo: '',
  },
  procesadores: 2,
  conOtro: null,
  hola: 'fuera',
  tablas: 'suyas',
  acceso: null,
  vector: 'no-hay',
  choca: false,
  numero: '8',
  filas: ['terminal', 'terminal', 'terminal', ''],
  carpeta: '/tmp',
  busca: '',
  manejador: false,
  pendiente: '',
  recorrido: null,
  paso: 0,
};

/* ---- Los casos ---- */

interface Cambio extends Partial<Omit<Estado, Quien | 'recorrido' | 'paso'>> {
  readonly a?: Partial<Hilo>;
  readonly b?: Partial<Hilo>;
  readonly main?: Partial<Hilo>;
}

const accede = (de: Procesador, hacia: Sitio): Pick<Estado, 'acceso'> => ({ acceso: { de, hacia } });
const NADIE_ACCEDE = { acceso: null } as const satisfies Cambio;
const EN_SU_FICHA = { registros: 'ficha', estado: 'listo' } as const satisfies Partial<Hilo>;
const enEl = (registros: Procesador): Pick<Hilo, 'registros' | 'estado'> => ({ registros, estado: 'corre' });
/** Lo que hace en su función quien no suma. */
const haciendo = (nombre: string, siguiente: string, eax = '0'): Partial<Hilo> => ({
  ...llamadas(nombre),
  siguiente,
  eax,
  delContador: false,
});
/** Y quien se ha dormido dentro de una llamada. */
const dormido = (nombre: string, dentro: string): Partial<Hilo> => ({
  ...haciendo(nombre, dentro, '202'),
  ...llamadas(nombre, dentro),
  registros: 'ficha',
  estado: 'espera',
});
/** De quien se acaba queda la pila, con sus cosas, hasta que nazca otro. */
const ACABADO = {
  registros: 'nada',
  vivo: '0',
  marcos: [],
  tiene: SIN_FICHA,
} as const satisfies Partial<Hilo>;
const NO_EXISTE = { registros: 'nada', marcos: [], tiene: NADA } as const satisfies Partial<Hilo>;
/** Todo el proceso se acaba, y de él solo queda la ficha del primer hilo, con lo que hay que contarle al padre. */
const SE_ACABA = (como: string): Cambio => ({
  memoria: false,
  global: null,
  puntero: false,
  a: NO_EXISTE,
  b: NO_EXISTE,
  main: { registros: 'nada', marcos: [], estado: como, tiene: { ...NADA, ficha: true } },
  filas: ['', '', '', ''],
  tablas: 'suyas',
  acceso: null,
  choca: false,
});
const CON_EL_3 = (abierto: string): Filas => ['terminal', 'terminal', 'terminal', abierto];
/** Los programas en los que A hace otra cosa y el contador es solo de B. */
const SOLO_SUMA_B = { b: suma(41) } as const satisfies Cambio;

/** A ha dado ya sus diez millones de vueltas, y a B le quedan 3 872 612. Desde aquí suma sin que nadie lo estorbe. */
const B_VA_POR_LA_MITAD = {
  b: { siguiente: 'cargar', eax: '7818033', ...suma(6127388) },
  ...contador(7818033),
} as const satisfies Cambio;

const CASOS = {
  'una-suma-perdida': [
    { a: { siguiente: 'guardar', eax: '42' } },
    { a: { siguiente: 'i + 1' }, ...contador(42), ...accede('a', 'global') },
    { b: { siguiente: 'guardar', eax: '42' }, ...NADIE_ACCEDE },
    { b: { siguiente: 'i + 1' }, ...accede('b', 'global') },
    { a: { siguiente: 'cargar', ...suma(21) }, b: { siguiente: 'cargar', ...suma(22) }, ...NADIE_ACCEDE },
  ],
  'una-detras-de-otra': [
    { b: { siguiente: 'cargar', eax: '39' } },
    { a: { siguiente: 'i + 1', eax: '42' }, ...contador(42), ...accede('a', 'global') },
    {
      a: { siguiente: 'cargar', ...suma(21) },
      b: { siguiente: 'sumar', eax: '42' },
      ...accede('b', 'global'),
    },
    { b: { siguiente: 'cargar', eax: '43', ...suma(22) }, ...contador(43) },
  ],
  'con-un-solo-procesador': [
    {
      procesadores: 1,
      a: { siguiente: 'guardar', eax: '42' },
      b: { ...EN_SU_FICHA, siguiente: 'cargar' },
    },
    { a: EN_SU_FICHA },
    {
      b: { ...enEl('a'), eax: '350041', ...suma(350021) },
      ...contador(350041),
      ...accede('a', 'global'),
    },
    { b: EN_SU_FICHA, a: enEl('a'), ...NADIE_ACCEDE },
    { a: { siguiente: 'cargar', ...suma(21) }, ...contador(42), ...accede('a', 'global') },
  ],
  'entra-otro-programa': [
    { a: EN_SU_FICHA, hola: 'ficha' },
    { tablas: 'de-hola' },
    { hola: 'procesador' },
    { b: { siguiente: 'cargar', eax: '61', ...suma(41) }, ...contador(61), ...accede('b', 'global') },
  ],
  'uno-espera-al-teclado': [
    { programa: 'que-lee', ...SOLO_SUMA_B, a: haciendo('lee', 'read') },
    { a: { registros: 'ficha', estado: 'espera', ...llamadas('lee', 'read') } },
    { b: { siguiente: 'cargar', eax: '1041', ...suma(1041) }, ...contador(1041), ...accede('b', 'global') },
    { a: { ...enEl('a'), ...haciendo('lee', '…', '1') }, ...NADIE_ACCEDE },
  ],

  'a-abre-un-archivo': [
    {
      programa: 'que-abre',
      global: { nombre: 'f', valor: '0' },
      a: haciendo('abre', 'f = 3', '3'),
      b: dormido('escribe', 'esperar'),
      filas: CON_EL_3('uno.txt'),
      ...accede('a', 'fila-3'),
    },
    { a: { siguiente: 'close f' }, global: { nombre: 'f', valor: '3' }, ...accede('a', 'global') },
    { b: { ...enEl('b'), ...haciendo('escribe', 'write f', '10') }, ...accede('b', 'fila-3') },
  ],
  'a-cierra-el-3': [
    {
      programa: 'que-abre',
      global: { nombre: 'f', valor: '3' },
      a: haciendo('abre', 'close f', '3'),
      b: haciendo('escribe', 'write f', '10'),
      filas: CON_EL_3('uno.txt'),
      ...accede('b', 'fila-3'),
    },
    { a: { siguiente: 'open dos', eax: '0' }, filas: CON_EL_3(''), ...accede('a', 'fila-3') },
    { b: { eax: '−1', errno: '9' }, ...accede('b', 'fila-3') },
    { a: { siguiente: '…', eax: '3' }, filas: CON_EL_3('dos.txt'), ...accede('a', 'fila-3') },
    { b: { eax: '10' }, ...accede('b', 'fila-3') },
  ],
  'dos-errores-a-la-vez': [
    {
      programa: 'que-falla',
      global: null,
      a: { ...haciendo('busca', 'errno', '−1'), errno: '2' },
      b: haciendo('escribe', 'write 7'),
    },
    { b: { siguiente: '…', eax: '−1', errno: '9' } },
    { a: { siguiente: '…', eax: '2' } },
  ],
  'un-errno-para-todos': [
    {
      programa: 'que-falla',
      global: { nombre: 'errno', valor: '2' },
      a: { ...haciendo('busca', 'errno', '−1'), errno: '' },
      b: { ...haciendo('escribe', 'write 7'), errno: '' },
      main: { errno: '' },
      ...accede('a', 'global'),
    },
    {
      b: { siguiente: '…', eax: '−1' },
      global: { nombre: 'errno', valor: '9' },
      ...accede('b', 'global'),
    },
    { a: { siguiente: '…', eax: '9' }, ...accede('a', 'global') },
  ],
  'a-cambia-de-carpeta': [
    {
      programa: 'que-se-mueve',
      global: null,
      a: haciendo('mueve', '…'),
      b: haciendo('abre', 'open datos'),
      carpeta: '/',
    },
    { b: { siguiente: '…', eax: '−1', errno: '2' }, busca: 'datos.txt' },
  ],

  'llega-un-aviso': [
    { manejador: true, pendiente: '10' },
    { pendiente: '', main: { senal: '10', estado: 'listo' } },
    {
      a: EN_SU_FICHA,
      main: {
        ...enEl('a'),
        senal: '',
        siguiente: 'avisa',
        eax: '0',
        ...llamadas('main', 'join', 'avisa'),
      },
    },
    { main: { ...DORMIDO_EN_JOIN, siguiente: 'join A' }, a: enEl('a') },
  ],
  'main-no-la-quiere': [
    { manejador: true, main: { bloquea: '10' } },
    { pendiente: '10' },
    { pendiente: '', a: { senal: '10' } },
    {
      a: {
        senal: '',
        siguiente: 'avisa',
        eax: '0',
        delContador: false,
        marcos: [enSuma(20), { nombre: 'regs.', guarda: ['eax', '41'] }, { nombre: 'avisa' }],
      },
    },
    { a: { siguiente: 'sumar', eax: '41', delContador: true, ...suma(20) } },
  ],

  'a-le-da-su-i': [
    {
      programa: 'que-apunta',
      puntero: true,
      ...contador(20),
      a: { siguiente: 'cargar', eax: '20' },
      b: haciendo('pisa', '*p = 0'),
    },
    { a: suma(0), b: { siguiente: '…' }, ...accede('b', 'i') },
    { a: { eax: '21', ...suma(1) }, ...contador(21), ...accede('a', 'global') },
  ],
  'a-se-pasa-del-final': [
    {
      programa: 'baja',
      ...SOLO_SUMA_B,
      a: { ...haciendo('baja', 'baja'), ...llamadas('baja', 'baja', 'baja') },
    },
    { a: { llena: true }, choca: true },
    { a: { senal: '11' } },
    SE_ACABA('señal 11'),
  ],
  'salta-por-encima': [
    {
      programa: 'grande',
      ...SOLO_SUMA_B,
      a: { ...haciendo('grande', 'v[0] = 1'), llena: true },
      vector: 'sin-escribir',
    },
    { a: { siguiente: '…' }, vector: 'escrito' },
    { a: { siguiente: 'v[65536]' }, vector: 'no-hay', choca: true },
  ],

  'como-nace-b': [
    {
      ...contador(2000),
      a: { siguiente: 'cargar', eax: '2000', ...suma(2000) },
      b: { ...NO_EXISTE, tiene: { ...NADA, pila: true }, delContador: false, eax: '0' },
      main: { ...enEl('b'), siguiente: 'crear', eax: '0', ...llamadas('main', 'crear') },
    },
    {
      ...contador(8000),
      a: { eax: '8000', ...suma(8000) },
      b: { tiene: { ...TODO, ficha: false } },
    },
    {
      ...contador(14000),
      a: { eax: '14000', ...suma(14000) },
      b: { ...EN_SU_FICHA, tiene: TODO, siguiente: 'suma' },
    },
    {
      ...contador(20000),
      a: { eax: '20000', ...suma(20000) },
      b: { ...enEl('b'), siguiente: 'cargar', ...suma(0) },
      main: { ...DORMIDO_EN_JOIN, siguiente: 'join A' },
    },
  ],
  'a-acaba': [
    {
      a: { siguiente: 'acabar', eax: '0', delContador: false, marcos: [] },
      ...B_VA_POR_LA_MITAD,
    },
    { a: ACABADO },
    { main: { ...enEl('a'), siguiente: 'join B', eax: '0', ...llamadas('main') } },
    { main: { ...DORMIDO_EN_JOIN } },
    {
      b: ACABADO,
      main: { ...enEl('a'), siguiente: 'printf', eax: '11690645', delContador: true, ...llamadas('main') },
      ...contador(11690645),
      ...accede('a', 'global'),
    },
  ],
  'nace-otro-en-su-sitio': [
    {
      programa: 'que-vuelve-a-crear',
      puntero: true,
      a: ACABADO,
      ...B_VA_POR_LA_MITAD,
      main: { ...enEl('a'), siguiente: 'crear C', eax: '0', ...llamadas('main') },
    },
    {
      a: {
        ...EN_SU_FICHA,
        nombre: 'C',
        numero: '11',
        siguiente: 'suma',
        eax: '0',
        delContador: false,
        vivo: '2',
        tiene: TODO,
      },
      main: { siguiente: 'leer *p' },
    },
    {
      a: { ...enEl('b'), siguiente: 'cargar', eax: '7818333', delContador: true, ...suma(300) },
      b: EN_SU_FICHA,
      ...contador(7818333),
      main: { siguiente: '…', eax: '300' },
      ...accede('a', 'i'),
    },
  ],
  'main-no-espera': [
    {
      programa: 'sin-join',
      ...contador(20),
      a: { siguiente: 'cargar', eax: '20' },
      b: { ...EN_SU_FICHA, siguiente: 'suma', eax: '0', delContador: false, marcos: [] },
      main: { ...enEl('b'), siguiente: 'return', eax: '0', ...llamadas('main') },
    },
    SE_ACABA('código 0'),
  ],
  'main-se-va': [
    {
      programa: 'que-se-va',
      main: { registros: 'nada', estado: 'zombi', marcos: [], siguiente: 'irse' },
    },
    SE_ACABA('código 0'),
  ],
  'b-llama-a-execve': [
    { programa: 'que-se-cambia', b: haciendo('cambia', 'execve') },
    {
      a: { registros: 'nada', tiene: SIN_FICHA },
      b: { numero: '8' },
      main: { registros: 'nada', tiene: SIN_FICHA },
    },
    {
      memoria: false,
      global: null,
      a: NO_EXISTE,
      b: { marcos: [], tiene: { ...NADA, ficha: true } },
      main: NO_EXISTE,
    },
    {
      programa: 'pwd',
      memoria: true,
      b: { nombre: 'main', siguiente: 'getcwd', pilaDe: 'main' },
      main: { ...llamadas('main'), tiene: { ...NADA, pila: true, propio: true } },
    },
  ],
  'a-llama-a-fork': [
    {
      programa: 'que-se-copia',
      numero: '11',
      conOtro: 'b',
      a: { numero: '11', siguiente: 'cargar', eax: '0', delContador: false },
      b: { registros: 'nada', tiene: SIN_FICHA },
      main: { registros: 'nada', tiene: SIN_FICHA },
    },
    { a: { eax: '51', delContador: true, ...suma(30) }, ...contador(51), ...accede('a', 'global') },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

const conCambio = (estado: Estado, { a, b, main, ...resto }: Cambio): Estado => ({
  ...estado,
  ...resto,
  a: { ...estado.a, ...a },
  b: { ...estado.b, ...b },
  main: { ...estado.main, ...main },
});

const PASOS: Readonly<Record<string, readonly Estado[]>> = Object.fromEntries(
  Object.entries(CASOS).map(([recorrido, cambios]) => {
    const estados: Estado[] = [];
    cambios.forEach((cambio, paso) => {
      estados.push({ ...conCambio(estados.at(-1) ?? REPOSO, cambio), recorrido, paso });
    });
    return [recorrido, estados];
  }),
);

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;
