/**
 * Cómo está la memoria en cada paso de cada recorrido. Lo que pone en cada palabra se ha leído ejecutando
 * `ejemplos/pyobject/situaciones`, y `lam-cabecera-pyobject.prueba.ts` lo compara renglón a renglón.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

export interface LaParticula {
  readonly contador: string;
  /** Si el nombre `p` la tiene. */
  readonly p: boolean;
  /** Quién más: otro nombre, la variable de un `for` o una lista. */
  readonly otro: 'q' | 'c' | 'caja' | null;
  /** Una referencia débil, o lo que contesta cuando ya no lleva a nadie. */
  readonly debil: 'ref' | 'None' | null;
  /** El diccionario de campos: el que usa los valores de la partícula, o el que se los ha quedado. */
  readonly dicc: 'comparte' | 'se los queda' | null;
  /** Lo que el recolector escribe en `_gc_prev` mientras trabaja. */
  readonly copia: '1' | '0' | null;
  readonly tipo: 'Particula' | 'Otra' | 'object';
  readonly x: '0.5' | '1.5' | '2.5' | '7.5' | null;
  readonly v: '3' | "'3'" | null;
  /** Si se ha leído de un archivo otro 3, que es un texto. */
  readonly leido: boolean;
  /** Cómo se llama el tercer campo, y si hay un cuarto. */
  readonly tercero: 'masa' | 'yo' | '__call__' | null;
  readonly cuarto: boolean;
  /** En qué orden se pusieron. */
  readonly orden: string;
  /**
   * Qué queda de ella. Al destruirla sale primero de la lista del recolector, después suelta sus campos, y al final su
   * memoria queda libre.
   */
  readonly queda: 'todo' | 'fuera de la lista' | 'sin campos' | 'nada';
  /** Cuántos trozos se han puesto ya: la cabecera, lo de delante, los valores y el relleno. */
  readonly trozos: 1 | 2 | 3 | 4;
  /** Hecha con `__slots__`. */
  readonly apretada: boolean;
  /** La página de memoria en la que está: la comparten dos procesos, o ya hay una copia para cada uno. */
  readonly pagina: 'de los dos' | 'copiada' | null;
}

export interface LaClase {
  readonly contador: '5' | '4' | '3';
  /** Si el nombre `Particula` la tiene. */
  readonly nombre: boolean;
  /** El tercero de los nombres de campo que tiene apuntados. */
  readonly tercero: 'masa' | 'yo' | '__call__' | 'color' | null;
  /** Si tiene una función con la que llamar a sus partículas. */
  readonly seLlama: boolean;
  /** El contador de la clase `Otra`, si está. */
  readonly otra: '4' | '5' | null;
}

export interface ElEntero {
  /** Cuál de los enteros está en el sitio del 5. */
  readonly vale: Entero;
  readonly n: boolean;
  /** Quién más tiene que ver con él: una lista con un millón de cincos, otro nombre o una extensión antigua. */
  readonly otro: 'un millón' | 'm' | 'extensión' | null;
  /** Lo que dice su cabecera, si no es lo de siempre. */
  readonly cabecera?: readonly [contador: string, desborde: string, marcas: string];
}

export interface Estado {
  readonly particula: LaParticula;
  readonly clase: LaClase;
  readonly entero: ElEntero;
  /** Se ha subido la regla que dice cuántos bytes mide cada trozo. */
  readonly regla: boolean;
  /** Lo que se enciende, por el nombre de su pieza. */
  readonly mira?: string;
  /** Qué está leyendo el intérprete. */
  readonly lee?: Lectura;
}

export type Lectura = 'contador' | 'clase' | 'destruir' | 'llamar' | 'recorrer' | 'nombres' | 'valor-x';

const INMORTAL = ['3·2³⁰', '0', '5'] as const;
const CORRIENTE = ['1', '0', '0'] as const;

/** Unos cuantos enteros: su cabecera, su tipo, su etiqueta entera y partida en dígitos, pequeño y signo, y sus dígitos. */
export const ENTEROS = {
  '5': { cabecera: INMORTAL, tipo: 'int', etiqueta: 12, partida: ['1', '1', '00'], digitos: ['5'] },
  '−5': { cabecera: INMORTAL, tipo: 'int', etiqueta: 14, partida: ['1', '1', '10'], digitos: ['5'] },
  '0': { cabecera: INMORTAL, tipo: 'int', etiqueta: 5, partida: ['0', '1', '01'], digitos: ['0'] },
  '1': { cabecera: INMORTAL, tipo: 'int', etiqueta: 12, partida: ['1', '1', '00'], digitos: ['1'] },
  True: { cabecera: INMORTAL, tipo: 'bool', etiqueta: 8, partida: ['1', '0', '00'], digitos: ['1'] },
  '257': { cabecera: CORRIENTE, tipo: 'int', etiqueta: 8, partida: ['1', '0', '00'], digitos: ['257'] },
  '2³⁰−1': { cabecera: CORRIENTE, tipo: 'int', etiqueta: 8, partida: ['1', '0', '00'], digitos: ['2³⁰−1'] },
  '2³⁰': { cabecera: CORRIENTE, tipo: 'int', etiqueta: 16, partida: ['2', '0', '00'], digitos: ['0', '1'] },
} as const;
export type Entero = keyof typeof ENTEROS;

export const REPOSO: Estado = {
  particula: {
    contador: '1',
    p: true,
    otro: null,
    debil: null,
    dicc: null,
    copia: null,
    tipo: 'Particula',
    x: '0.5',
    v: '3',
    leido: false,
    tercero: null,
    cuarto: false,
    orden: 'x v',
    queda: 'todo',
    trozos: 4,
    apretada: false,
    pagina: null,
  },
  clase: { contador: '5', nombre: true, tercero: null, seLlama: false, otra: null },
  entero: { vale: '5', n: false, otro: null },
  regla: false,
};

interface Cambios {
  readonly clase?: Partial<LaClase>;
  readonly entero?: Partial<ElEntero>;
  readonly regla?: boolean;
  readonly lee?: Lectura;
}

const paso = (
  mira: string,
  particula: Partial<LaParticula> = {},
  { clase = {}, entero = {}, ...mas }: Cambios = {},
): Estado => ({
  ...REPOSO,
  ...mas,
  particula: { ...REPOSO.particula, ...particula },
  clase: { ...REPOSO.clase, ...clase },
  entero: { ...REPOSO.entero, ...entero },
  mira,
});
const enElEntero = (mira: string, entero: Partial<ElEntero>): Estado => paso(mira, {}, { entero });

/** Un campo nuevo se apunta en la clase la primera vez, y ahí se sabe qué hueco le toca. */
const conTercero = (tercero: 'masa' | 'yo' | '__call__') =>
  [{ tercero, orden: `x v ${tercero}` }, { clase: { tercero } }] as const;

const [CON_MASA, MASA] = conTercero('masa');
const [CON_YO, YO] = conTercero('yo');
const [CON_CALL, CALL] = conTercero('__call__');
const COLOR = { clase: { tercero: 'color' } } as const;
/** Nadie la tiene. */
const SOLA = { p: false, contador: '0' } as const;

export const estadoDelPaso = pasosDe<Estado>({
  'una-referencia-mas': [paso('contador'), paso('contador', { otro: 'q', contador: '2' }), paso('contador')],
  'un-proceso-que-lee': [
    paso('contador', { pagina: 'de los dos' }),
    paso('contador', { pagina: 'copiada', otro: 'c', contador: '2' }),
    paso('contador', { pagina: 'copiada' }),
  ],
  'el-contador-lleno': [
    paso('contador', { otro: 'caja', contador: '2³¹−1' }),
    paso('contador', { otro: 'caja', contador: '2³¹' }),
    paso('contador', { contador: '2³¹' }),
    paso('contador', { p: false, contador: '2³¹−1' }),
  ],
  'una-referencia-debil': [
    paso('debiles', { debil: 'ref' }),
    paso('debiles', { ...SOLA, debil: 'None', queda: 'fuera de la lista' }),
    paso('debiles', { ...SOLA, debil: 'None', queda: 'nada' }, { clase: { contador: '4' } }),
  ],

  'pedir-el-diccionario': [
    paso('diccionario', { dicc: 'comparte' }),
    paso('valor-x', { dicc: 'comparte', x: '7.5' }),
  ],
  'cambiar-un-campo': [
    paso('nombres', {}, { lee: 'nombres' }),
    paso('valor-x', { x: '1.5' }, { lee: 'valor-x' }),
  ],
  'borrar-un-campo': [paso('valor-x', { x: null, orden: 'v' }), paso('orden', { x: '2.5', orden: 'v x' })],
  'un-texto-en-v': [paso('valor-v', { leido: true }), paso('valor-v', { leido: true, v: "'3'" })],
  'un-campo-mas': [paso('nombres', {}, MASA), paso('valor-libre', CON_MASA, MASA)],
  'el-cuarto-campo': [
    paso('cuantos', CON_MASA, MASA),
    paso('diccionario', { ...CON_MASA, cuarto: true, dicc: 'se los queda' }, MASA),
  ],
  'dos-terceros-campos': [
    paso('nombres', {}, COLOR),
    paso('diccionario', { ...CON_MASA, dicc: 'se los queda' }, COLOR),
  ],

  'un-circulo': [
    paso('valor-libre', { ...CON_YO, contador: '2' }, YO),
    paso('contador', { ...CON_YO, p: false }, YO),
  ],
  'buscar-el-circulo': [
    paso('contador', { ...CON_YO, p: false }, YO),
    paso('anterior', { ...CON_YO, p: false, copia: '1' }, YO),
    paso('recorrer', { ...CON_YO, p: false, copia: '1' }, { ...YO, lee: 'recorrer' }),
    paso('anterior', { ...CON_YO, p: false, copia: '0' }, YO),
    paso('particula', { ...SOLA, queda: 'nada' }, { clase: { ...YO.clase, contador: '4' } }),
  ],
  'salir-de-la-lista': [
    paso('siguiente'),
    paso('siguiente', { ...SOLA, queda: 'fuera de la lista' }),
    paso('siguiente', { ...SOLA, queda: 'nada' }, { clase: { contador: '4' } }),
  ],
  'hasta-la-funcion': [
    paso('contador', SOLA, { lee: 'contador' }),
    paso('puntero-al-tipo', SOLA, { lee: 'clase' }),
    paso('destruir', SOLA, { lee: 'destruir' }),
    paso('siguiente', { ...SOLA, queda: 'fuera de la lista' }),
    paso('valores', { ...SOLA, queda: 'sin campos' }),
    paso('particula', { ...SOLA, queda: 'nada' }),
    paso('cabecera-de-la-clase', { ...SOLA, queda: 'nada' }, { clase: { contador: '4' } }),
  ],
  'guardarse-al-morir': [
    paso('destruir', SOLA, { lee: 'destruir' }),
    paso('contador', { p: false, otro: 'caja' }),
    paso('particula', { ...SOLA, queda: 'nada' }, { clase: { contador: '4' } }),
  ],

  'otra-clase': [
    paso('puntero-al-tipo', {}, { clase: { otra: '4' } }),
    paso('diccionario', { dicc: 'se los queda' }, { clase: { otra: '4' } }),
    paso('puntero-al-tipo', { tipo: 'Otra', dicc: 'se los queda' }, { clase: { contador: '4', otra: '5' } }),
  ],
  'la-clase-sin-nombre': [
    paso('cabecera-de-la-clase'),
    paso('cabecera-de-la-clase', {}, { clase: { nombre: false, contador: '4' } }),
    paso('cabecera-de-la-clase', { ...SOLA, queda: 'nada' }, { clase: { nombre: false, contador: '3' } }),
  ],
  'llamar-a-la-particula': [
    paso('llamar', {}, { lee: 'llamar' }),
    paso('valor-libre', CON_CALL, { ...CALL, lee: 'llamar' }),
    paso('llamar', CON_CALL, { clase: { ...CALL.clase, seLlama: true }, lee: 'llamar' }),
  ],

  'lo-que-mide': [
    paso('cabecera', { tipo: 'object', trozos: 1 }, { regla: true }),
    paso('delante', { trozos: 2 }, { regla: true }),
    paso('valores', { trozos: 3 }, { regla: true }),
    paso('relleno', {}, { regla: true }),
  ],
  'con-slots': [
    paso('particula', {}, { regla: true }),
    paso('particula', { apretada: true }, { regla: true }),
    paso('particula', { apretada: true, tercero: 'masa' }, { regla: true }),
  ],

  'una-referencia-a-un-cinco': [
    enElEntero('contador-del-cinco', { n: true }),
    enElEntero('contador-del-cinco', { n: true, otro: 'un millón' }),
  ],
  'sumar-sin-mirar': [
    enElEntero('contador-del-cinco', { otro: 'extensión', cabecera: ['2³²−1', '0', '5'] }),
    enElEntero('desborde-del-cinco', { otro: 'extensión', cabecera: ['0', '1', '5'] }),
    enElEntero('marcas-del-cinco', { cabecera: ['3·2³⁰', '1', '1'] }),
  ],
  'uno-y-true': [enElEntero('tipo-del-cinco', { vale: '1' }), enElEntero('tipo-del-cinco', { vale: 'True' })],
  'el-signo': [enElEntero('etiqueta', { vale: '−5' }), enElEntero('etiqueta', { vale: '0' })],
  'un-257': [
    enElEntero('cinco', { vale: '257', n: true }),
    enElEntero('contador-del-cinco', { vale: '257', n: true, otro: 'm', cabecera: ['2', '0', '0'] }),
  ],
  'dos-elevado-a-treinta': [enElEntero('digito', { vale: '2³⁰−1' }), enElEntero('digito', { vale: '2³⁰' })],
}) satisfies EstadoDelPaso<Estado>;
