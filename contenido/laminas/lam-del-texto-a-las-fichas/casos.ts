/**
 * Las líneas que se parten y lo que se ve en cada paso. Los estados llevan el número que tienen en
 * `ejemplos/gramaticas/de-l`, y de allí salen también las fichas y los caminos. Que coincidan lo mira
 * `pruebas/laminas/lam-del-texto-a-las-fichas.prueba.ts`.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Una por cada surco, en el orden de las reglas. */
export const CLASES = ['reservada', 'nombre', 'entero', 'real', 'símbolo'] as const;
export type Clase = (typeof CLASES)[number];

export interface Ficha {
  /** El carácter en el que empieza, contando desde 0. */
  readonly desde: number;
  readonly texto: string;
  readonly clase: Clase;
  readonly pieza: string;
}
export interface Linea {
  readonly texto: string;
  readonly fichas: readonly Ficha[];
  /** Los caracteres que se quedan sin ficha y no son un hueco. */
  readonly sueltos: readonly number[];
}

const RESERVADAS = new Set(['si', 'sino', 'no', 'sea', 'para', 'en']);
function claseDe(texto: string): Clase {
  if (RESERVADAS.has(texto)) return 'reservada';
  if (/^\p{L}/u.test(texto)) return 'nombre';
  if (/^-?[0-9]+$/u.test(texto)) return 'entero';
  return /^[0-9]/u.test(texto) ? 'real' : 'símbolo';
}

/** Una línea y sus fichas, con un espacio entre cada dos. `piezas` dice de cuál es la que empieza en cada carácter. */
function partida(
  texto: string,
  trozos: string,
  piezas: Readonly<Record<number, string>> = {},
  sueltos: readonly number[] = [],
): Linea {
  let hasta = 0;
  const fichas = trozos
    .split(' ')
    .filter((trozo) => trozo !== '')
    .map((trozo): Ficha => {
      const desde = texto.indexOf(trozo, hasta);
      if (desde === -1) throw new RangeError(`En «${texto}» no está «${trozo}»`);
      hasta = desde + trozo.length;
      return { desde, texto: trozo, clase: claseDe(trozo), pieza: piezas[desde] ?? 'fichas' };
    });
  return { texto, fichas, sueltos };
}

const TRECE = 'si p . y < 0.0 y p . vy < 0.0 {';
const LA_5 = '    si p.y < 0.0 y p.vy < 0.0 {';
const BUENA = partida(LA_5, TRECE, {
  4: 'reservada-si',
  8: 'punto',
  9: 'campo-y',
  13: 'real',
  17: 'operador-y',
});
/** Las demás. Donde un caso habla de una ficha, es de la pieza que la cuenta. */
export const LINEAS = {
  buena: BUENA,
  apretada: partida('    si p.y<0.0 y p.vy<0.0{', TRECE),
  pegada: partida('    sip.y<0.0yp.vy<0.0{', 'sip . y < 0.0 yp . vy < 0.0 {'),
  comentada: partida('#   si p.y < 0.0 y p.vy < 0.0 {', ''),
  revuelta: partida('    {p < si 0.0 .vy y 0.0 y. <p', '{ p < si 0.0 . vy y 0.0 y . < p'),
  sinPunto: partida('    si p y < 0.0 y p.vy < 0.0 {', 'si p y < 0.0 y p . vy < 0.0 {', { 9: 'campo-y' }),
  conVariable: partida('    si y < 1.0 y y > 0.0 {', 'si y < 1.0 y y > 0.0 {', {
    7: 'operador-y',
    15: 'operador-y',
    17: 'operador-y',
  }),
  conEntero: partida('    si p.y < 0 {', 'si p . y < 0 {', { 13: 'real' }),
  para: partida('    para i en 0..n {', 'para i en 0 .. n {', { 14: 'punto', 15: 'punto' }),
  ceros: partida('    sea n = 007;', 'sea n = 0 0 7 ;', { 12: 'real', 13: 'real', 14: 'real' }),
  resta: partida('    sea m = n-1;', 'sea m = n - 1 ;', { 12: 'real', 13: 'real', 14: 'real' }),
  /** Lo que saldría si el signo formara parte del entero. */
  restaConSigno: partida('    sea m = n-1;', 'sea m = n -1 ;', { 12: 'real', 13: 'real' }),
  sinoSiNo: partida('    } sino si no a {', '} sino si no a {'),
  reservadas: partida('    si sino', 'si sino', { 4: 'reservada-si', 7: 'reservada-si' }),
  parecidas: partida('    siesta sinónimo', 'siesta sinónimo', { 4: 'reservada-si', 11: 'reservada-si' }),
  desconocida: partida('    si n & m {', 'si n m {', {}, [9]),
  abierta: partida('    sea s = "suelo;', 'sea s =', {}, [12, 13, 14, 15, 16, 17, 18]),
  /** Para seguir, L supone que la comilla iba justo antes del `;`. */
  supuesta: partida('    sea s = "suelo;', 'sea s = ;', {}, [12, 13, 14, 15, 16, 17]),
  /** Lo que saldría si se cortara en cuanto lo leído vale. */
  troceada: partida(LA_5, 's i p . y < 0 . 0 y p . v y < 0 . 0 {', { 13: 'real', 14: 'real', 15: 'real' }),
} satisfies Readonly<Record<string, Linea>>;

/** Lo que se lleva leído del trozo de ahora. */
export interface Lectura {
  readonly desde: number;
  /** Los estados por los que se ha pasado. Hay uno por cada carácter, y el 0 delante. */
  readonly camino: readonly number[];
  /** El carácter que viene ya se ha mirado, y no hay por dónde seguir. */
  readonly para?: true;
}

export interface Estado {
  readonly linea: Linea;
  /** Cuántos caracteres se han cortado ya. */
  readonly cortados: number;
  readonly lee?: Lectura;
  readonly habla?: string;
  /** Las fichas que se encienden, por el carácter en el que empiezan. Sin decir nada, las de la pieza que habla. */
  readonly luces?: readonly number[];
  /** `si` también encaja como nombre, y pierde el empate. */
  readonly empate?: true;
  /** De lo que hay delante a la ficha que se entiende por ello. */
  readonly mira: readonly (readonly [de: number, a: number])[];
  /** Hay que volver a la marca y leer otra vez lo que va detrás. */
  readonly vuelve?: true;
  /** Lo que dice L de esa línea. */
  readonly dice?: string;
  /** Se deja sitio delante para lo que dice, también en los pasos en los que no lo ha dicho todavía. */
  readonly amplio?: true;
}

const nueva = (linea: Linea): Estado => ({ linea, cortados: 0, mira: [] });
const entera = (linea: Linea): Estado => ({ linea, cortados: linea.texto.length, mira: [] });
/** Delante de cada `y` está lo que la hace campo o la hace operador. */
const DE_CADA_Y = [
  [8, 9],
  [13, 17],
] as const;
export const REPOSO: Estado = { ...entera(BUENA), mira: DE_CADA_Y, luces: [9, 17] };
const veces = (cuantas: number, estado: number): readonly number[] =>
  Array.from({ length: cuantas }, () => estado);

const CASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cortar-la-linea': [
    { ...nueva(BUENA), cortados: 4, lee: { desde: 0, camino: [0, 1, 1, 1, 1], para: true }, habla: 'huecos' },
    { ...nueva(BUENA), cortados: 4, lee: { desde: 4, camino: [0, 20, 37], para: true }, habla: 'automata' },
    {
      ...nueva(BUENA),
      cortados: 6,
      lee: { desde: 4, camino: [0, 20, 37], para: true },
      habla: 'reservada-si',
      empate: true,
    },
    { ...nueva(BUENA), cortados: 10, lee: { desde: 9, camino: [0, 12], para: true }, habla: 'campo-y' },
    { ...nueva(BUENA), cortados: 16, lee: { desde: 13, camino: [0, 9, 24, 39], para: true }, habla: 'real' },
    { ...nueva(BUENA), cortados: 18, lee: { desde: 17, camino: [0, 12], para: true }, habla: 'operador-y' },
    { ...REPOSO, habla: 'fichas' },
  ],

  'letra-a-letra': [
    { ...nueva(BUENA), cortados: 4, lee: { desde: 4, camino: [0, 20] }, habla: 'automata' },
    { ...nueva(BUENA), cortados: 4, lee: { desde: 4, camino: [0, 20, 37] }, habla: 'automata' },
    { ...nueva(BUENA), cortados: 4, lee: { desde: 4, camino: [0, 20, 37], para: true }, habla: 'automata' },
    { ...nueva(BUENA), cortados: 6, lee: { desde: 6, camino: [0] }, habla: 'ultimo-bueno', luces: [4] },
  ],
  'el-mismo-sitio': [
    {
      ...nueva(LINEAS.sinoSiNo),
      cortados: 6,
      lee: { desde: 6, camino: [0, 20, 37, 17] },
      habla: 'automata',
    },
    { ...nueva(LINEAS.sinoSiNo), cortados: 14, lee: { desde: 14, camino: [0, 17] }, habla: 'automata' },
    { ...nueva(LINEAS.sinoSiNo), cortados: 14, lee: { desde: 14, camino: [0, 17, 31] }, habla: 'automata' },
  ],

  'los-que-sobran': [
    { ...nueva(BUENA), habla: 'huecos' },
    { ...nueva(LINEAS.apretada), habla: 'huecos' },
    { ...entera(LINEAS.apretada), habla: 'fichas' },
  ],
  'sin-ninguno': [
    { ...nueva(LINEAS.pegada), habla: 'huecos' },
    {
      ...nueva(LINEAS.pegada),
      cortados: 4,
      lee: { desde: 4, camino: [0, 20, 37, 12], para: true },
      habla: 'automata',
    },
    { ...entera(LINEAS.pegada), habla: 'fichas', luces: [4, 13] },
  ],
  comentada: [
    { ...nueva(LINEAS.comentada), lee: { desde: 0, camino: [0, 4] }, habla: 'texto' },
    { ...nueva(LINEAS.comentada), lee: { desde: 0, camino: [0, ...veces(12, 4)] }, habla: 'automata' },
    { ...entera(LINEAS.comentada), lee: { desde: 0, camino: [0, ...veces(31, 4)] }, habla: 'huecos' },
  ],

  'volver-atras': [
    { ...nueva(LINEAS.para), cortados: 14, lee: { desde: 14, camino: [0, 9] }, habla: 'ultimo-bueno' },
    { ...nueva(LINEAS.para), cortados: 14, lee: { desde: 14, camino: [0, 9, 24] }, habla: 'ultimo-bueno' },
    {
      ...nueva(LINEAS.para),
      cortados: 14,
      lee: { desde: 14, camino: [0, 9, 24], para: true },
      habla: 'ultimo-bueno',
      vuelve: true,
    },
    {
      ...nueva(LINEAS.para),
      cortados: 17,
      lee: { desde: 15, camino: [0, 8, 5], para: true },
      habla: 'punto',
    },
  ],
  'ceros-delante': [
    { ...nueva(LINEAS.ceros), cortados: 12, lee: { desde: 12, camino: [0, 9] }, habla: 'ultimo-bueno' },
    {
      ...nueva(LINEAS.ceros),
      cortados: 12,
      lee: { desde: 12, camino: [0, 9, 25, 25] },
      habla: 'ultimo-bueno',
    },
    {
      ...nueva(LINEAS.ceros),
      cortados: 12,
      lee: { desde: 12, camino: [0, 9, 25, 25], para: true },
      habla: 'ultimo-bueno',
      vuelve: true,
    },
    {
      ...nueva(LINEAS.ceros),
      cortados: 15,
      lee: { desde: 14, camino: [0, 10], para: true },
      habla: 'real',
    },
  ],
  'si-cortara-antes': [
    {
      ...nueva(LINEAS.troceada),
      cortados: 5,
      lee: { desde: 4, camino: [0, 20] },
      habla: 'ultimo-bueno',
      luces: [4],
    },
    { ...nueva(LINEAS.troceada), cortados: 16, lee: { desde: 15, camino: [0, 9] }, habla: 'real' },
    { ...entera(LINEAS.troceada), habla: 'fichas' },
  ],

  'una-letra-mas': [
    {
      ...nueva(LINEAS.reservadas),
      cortados: 6,
      lee: { desde: 4, camino: [0, 20, 37], para: true },
      habla: 'automata',
      luces: [4],
    },
    {
      ...nueva(LINEAS.reservadas),
      cortados: 11,
      lee: { desde: 7, camino: [0, 20, 37, 17, 31], para: true },
      habla: 'automata',
      luces: [7],
    },
    {
      ...nueva(LINEAS.parecidas),
      cortados: 10,
      lee: { desde: 4, camino: [0, 20, 37, ...veces(4, 12)], para: true },
      habla: 'automata',
      luces: [4],
    },
    {
      ...nueva(LINEAS.parecidas),
      cortados: 19,
      lee: { desde: 11, camino: [0, 20, 37, 17, ...veces(5, 12)] },
      habla: 'automata',
      luces: [11],
    },
  ],

  'nadie-la-conoce': [
    {
      ...nueva(LINEAS.desconocida),
      cortados: 9,
      lee: { desde: 9, camino: [0], para: true },
      habla: 'automata',
    },
    {
      ...nueva(LINEAS.desconocida),
      cortados: 9,
      lee: { desde: 9, camino: [0], para: true },
      habla: 'texto',
      dice: 'L no usa el carácter & (U+0026).',
    },
    {
      ...entera(LINEAS.desconocida),
      habla: 'texto',
      luces: [11, 13],
      dice: 'L no usa el carácter & (U+0026).',
    },
  ],
  'comillas-sin-cerrar': [
    {
      ...nueva(LINEAS.abierta),
      cortados: 12,
      lee: { desde: 12, camino: [0, ...veces(4, 3)] },
      habla: 'automata',
    },
    {
      ...nueva(LINEAS.abierta),
      cortados: 12,
      lee: { desde: 12, camino: [0, ...veces(7, 3)] },
      habla: 'automata',
    },
    {
      ...nueva(LINEAS.abierta),
      cortados: 12,
      habla: 'texto',
      dice: 'Este texto no tiene la comilla del final.',
    },
    {
      ...entera(LINEAS.supuesta),
      habla: 'texto',
      luces: [18],
      dice: 'Este texto no tiene la comilla del final.',
    },
  ],

  revueltas: [
    { ...nueva(LINEAS.revuelta), habla: 'texto' },
    { ...entera(LINEAS.revuelta), habla: 'fichas' },
    {
      ...entera(LINEAS.revuelta),
      habla: 'fichas',
      luces: [4],
      dice: 'Aquí se abre un bloque que no es de nadie.',
    },
  ],
  'que-hay-delante': [
    { ...REPOSO, mira: [[8, 9]], habla: 'campo-y', luces: [9] },
    { ...REPOSO, habla: 'operador-y', luces: [17] },
  ],
  'tres-y': [
    { ...entera(LINEAS.conVariable), mira: [[4, 7]], habla: 'operador-y', luces: [7] },
    { ...entera(LINEAS.conVariable), mira: [[11, 15]], habla: 'operador-y', luces: [15] },
    { ...entera(LINEAS.conVariable), mira: [[15, 17]], habla: 'operador-y', luces: [17] },
  ],
  'sin-el-punto': [
    { ...entera(LINEAS.sinPunto), habla: 'fichas', luces: [7, 9] },
    { ...entera(LINEAS.sinPunto), mira: [[7, 9]], habla: 'campo-y' },
    {
      ...entera(LINEAS.sinPunto),
      mira: [[7, 9]],
      habla: 'fichas',
      luces: [11],
      dice: 'Falta un valor después de y, y hay <.',
    },
  ],

  'el-signo-aparte': [
    { ...entera(LINEAS.resta), habla: 'real' },
    { ...entera(LINEAS.restaConSigno), habla: 'real' },
  ],
  'un-cero-entero': [
    { ...entera(LINEAS.conEntero), habla: 'real' },
    {
      ...entera(LINEAS.conEntero),
      habla: 'real',
      luces: [9, 11, 13],
      dice: '< no puede con un Num y un Ent.',
    },
  ],
};

/** En los casos en los que L dice algo, la cámara ya está puesta para eso desde el primer paso. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = Object.fromEntries(
  Object.entries(CASOS).map(([caso, estados]) => [
    caso,
    estados.some(({ dice }) => dice !== undefined)
      ? estados.map((estado): Estado => ({ ...estado, amplio: true }))
      : estados,
  ]),
);
export const delCaso = pasosDe(PASOS);
