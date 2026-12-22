/**
 * Analizador léxico de L: parte el texto en fichas.
 *
 * En cada posición prueba todas las reglas. Gana la que cubre más texto y, si dos cubren lo mismo, la que
 * está antes en la lista. Con eso `sino` es una palabra reservada, `sinónimo` un nombre y `..` un símbolo.
 */
import {
  caracterDesconocido,
  ceroDelante,
  comentarioDeC,
  comillaSimple,
  corchete,
  enteroDemasiadoGrande,
  escapeDesconocido,
  espacioRaro,
  exponenteSinCifras,
  guionBajoSuelto,
  simboloDeImprenta,
  simboloDeOtroLenguaje,
  textoSinCerrar,
  unicodeInexistente,
  unicodeMalEscrito,
} from './errores-de-lexico.ts';
import type { ErrorDeL } from './errores.ts';
import {
  PALABRAS_BLANDAS,
  PALABRAS_RESERVADAS,
  REGLAS_LEXICAS,
  SIMBOLOS,
  esBlanda,
  esReservada,
  type ClaseDeFicha,
  type Ficha,
  type ReglaLexica,
} from './fichas.ts';
import { PRINCIPIO, bytesDeEscalar, tramoVacio, type Posicion, type Tramo } from './posicion.ts';

const MAYOR_ENT = 9_223_372_036_854_775_807n;

const LETRA = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ_';
const NOMBRE = new RegExp(`[${LETRA}][${LETRA}0-9]*`, 'uy');
const CIFRAS = String.raw`[0-9][0-9_]*`;
const ENTERO = new RegExp(CIFRAS, 'uy');
/** El exponente admite que falten sus cifras: `2.5e` es un número mal escrito, y no un número y un nombre. */
const REAL = new RegExp(String.raw`${CIFRAS}\.${CIFRAS}(?:[eE][+-]?[0-9]+|[eE][+-]?(?![${LETRA}]))?`, 'uy');
const TEXTO = /"(?:\\[^\n\r]|[^"\\\n\r])*(?:"|\\?)/uy;
const SEPARACION = /(?:[ \t\n\r]+|#[^\n\r]*)+/uy;
const ESPACIO_RARO = /[^\S \t\n\r]+/uy;
/** Lo que ninguna regla acepta, junto, para que un trozo pegado de otro sitio sea un solo error. */
const RESTO = new RegExp(
  String.raw`(?:(?![${LETRA}0-9"'#&|!\[\]\s])[^-.=!<>+*/%(){},:;−–—×÷≤≥≠→“”«»…])+`,
  'uy',
);

function longitud(patron: RegExp, texto: string, en: number): number {
  patron.lastIndex = en;
  return patron.exec(texto)?.[0].length ?? 0;
}

const masLarga = (palabras: readonly string[], texto: string, en: number): number =>
  palabras.reduce((mejor, p) => (p.length > mejor && texto.startsWith(p, en) ? p.length : mejor), 0);

const MEDIDAS: Readonly<Record<ReglaLexica, (texto: string, en: number) => number>> = {
  'palabra-reservada': (texto, en) => masLarga(PALABRAS_RESERVADAS, texto, en),
  'palabra-blanda': (texto, en) => masLarga(PALABRAS_BLANDAS, texto, en),
  nombre: (texto, en) => longitud(NOMBRE, texto, en),
  real: (texto, en) => longitud(REAL, texto, en),
  entero: (texto, en) => longitud(ENTERO, texto, en),
  texto: (texto, en) => longitud(TEXTO, texto, en),
  simbolo: (texto, en) => masLarga(SIMBOLOS, texto, en),
};

/** Una regla que encaja en una posición, con lo que cubre. */
export interface Candidata {
  readonly regla: ReglaLexica;
  readonly lexema: string;
}

/** Todas las reglas que encajan en una posición, de la ganadora a la peor. */
export function candidatas(texto: string, en: number): readonly Candidata[] {
  return REGLAS_LEXICAS.map((regla) => ({ regla, lexema: texto.slice(en, en + MEDIDAS[regla](texto, en)) }))
    .filter(({ lexema }) => lexema !== '')
    .sort((a, b) => b.lexema.length - a.lexema.length);
}

/** La posición que queda detrás de leer un trozo. Un `\r\n` es un solo salto de línea. */
export function avanzar(desde: Posicion, trozo: string): Posicion {
  let { linea, columna, desplazamiento, indice } = desde;
  let anterior = '';
  for (const escalar of trozo) {
    desplazamiento += bytesDeEscalar(escalar.codePointAt(0) ?? 0);
    indice += escalar.length;
    if (escalar === '\r' || (escalar === '\n' && anterior !== '\r')) {
      linea += 1;
      columna = 1;
    } else if (escalar !== '\n') columna += 1;
    anterior = escalar;
  }
  return { linea, columna, desplazamiento, indice };
}

/** Lo que sale de leer una posición: una ficha, un error o las dos cosas. */
interface Lectura {
  readonly ficha: Ficha | null;
  readonly errores: readonly ErrorDeL[];
  readonly fin: Posicion;
}

const sinGuiones = (cifras: string): string => cifras.replaceAll('_', '');
/** Los guiones bajos que no tienen una cifra a cada lado. */
const GUION_SUELTO = /_(?![0-9])|(?<![0-9])_/gu;

function leerNumero(lexema: string, tramo: Tramo): readonly [string, readonly ErrorDeL[]] {
  const limpio = lexema.replace(GUION_SUELTO, '');
  if (limpio !== lexema) return [sinGuiones(limpio), [guionBajoSuelto(lexema, limpio, tramo)]];
  return [sinGuiones(lexema), []];
}

function fichaEntera(lexema: string, tramo: Tramo): readonly [string, readonly ErrorDeL[]] {
  const [cifras, errores] = leerNumero(lexema, tramo);
  const sinCeros = cifras.replace(/^0+(?=[0-9])/u, '');
  if (errores.length > 0) return [sinCeros, errores];
  if (sinCeros !== cifras) return [sinCeros, [ceroDelante(lexema, sinCeros, tramo)]];
  return BigInt(cifras) > MAYOR_ENT ? ['0', [enteroDemasiadoGrande(lexema, tramo)]] : [cifras, []];
}

function fichaReal(lexema: string, tramo: Tramo): readonly [number, readonly ErrorDeL[]] {
  if (/[eE][+-]?$/u.test(lexema)) {
    return [Number.parseFloat(sinGuiones(lexema)), [exponenteSinCifras(lexema, tramo)]];
  }
  const [cifras, errores] = leerNumero(lexema, tramo);
  return [Number(cifras), errores];
}

const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['"', '"'],
  ['\\', '\\'],
  ['n', '\n'],
  ['t', '\t'],
]);
/** Un trozo corriente, un `\u{…}` bien o mal escrito, u otro escape. */
const TROZO_DE_TEXTO = /[^\\]+|\\u(?:\{[^}"\\]*\}?)?|\\./gsu;

function leerEscape(escape: string, tramo: Tramo): string | ErrorDeL {
  if (!escape.startsWith('\\u')) return ESCAPES.get(escape.slice(1)) ?? escapeDesconocido(escape, tramo);
  const cifras = /^\\u\{([0-9A-Fa-f]{1,6})\}$/u.exec(escape)?.[1];
  if (cifras === undefined) return unicodeMalEscrito(tramo);
  const numero = Number.parseInt(cifras, 16);
  const existe = numero <= 0x10_ffff && !(numero >= 0xd800 && numero <= 0xdfff);
  return existe ? String.fromCodePoint(numero) : unicodeInexistente(cifras, tramo);
}

const estaCerrado = (lexema: string): boolean =>
  lexema.length > 1 && lexema.endsWith('"') && !/(?<!\\)(?:\\\\)*\\"$/u.test(lexema);

function fichaDeTexto(lexema: string, tramo: Tramo): readonly [string, readonly ErrorDeL[]] {
  if (!estaCerrado(lexema)) return [lexema.slice(1), [textoSinCerrar(tramo)]];
  let valor = '';
  let posicion = avanzar(tramo.inicio, '"');
  const errores: ErrorDeL[] = [];
  for (const [trozo] of lexema.slice(1, -1).matchAll(TROZO_DE_TEXTO)) {
    const fin = avanzar(posicion, trozo);
    const leido = trozo.startsWith('\\') ? leerEscape(trozo, { inicio: posicion, fin }) : trozo;
    if (typeof leido === 'string') valor += leido;
    else errores.push(leido);
    posicion = fin;
  }
  return [valor, errores];
}

/**
 * A un texto sin cerrar no se le deja tragarse el `);` del final de su línea. Casi siempre lo que falta es la
 * comilla de justo antes, y así el resto del programa se lee como si estuviera.
 */
function recortar(lexema: string): string {
  const cola = /(?!^)\)*;[\s)}]*$/u.exec(lexema)?.index ?? lexema.length;
  return estaCerrado(lexema) ? lexema : lexema.slice(0, cola);
}

function claseDe(regla: ReglaLexica, lexema: string): ClaseDeFicha {
  if (regla === 'palabra-reservada' && esReservada(lexema)) return lexema;
  if (regla === 'simbolo') return SIMBOLOS.find((simbolo) => simbolo === lexema) ?? 'nombre';
  return regla === 'real' || regla === 'entero' || regla === 'texto' ? regla : 'nombre';
}

function leerFicha({ regla, lexema: entero }: Candidata, inicio: Posicion): Lectura {
  const lexema = regla === 'texto' ? recortar(entero) : entero;
  const fin = avanzar(inicio, lexema);
  const tramo = { inicio, fin };
  const [valor, errores] =
    regla === 'entero'
      ? fichaEntera(lexema, tramo)
      : regla === 'real'
        ? fichaReal(lexema, tramo)
        : regla === 'texto'
          ? fichaDeTexto(lexema, tramo)
          : ([null, []] as const);
  return { ficha: { clase: claseDe(regla, lexema), lexema, tramo, regla, valor }, errores, fin };
}

/** Los comentarios de C, enteros. En L ni `//` ni la barra con el asterisco pueden salir en un programa bueno. */
const COMENTARIO_DE_C = /\/\/[^\n\r]*|\/\*.*?(?:\*\/|$)/suy;
const ALGO_EN_LA_LINEA = /[^\S\n]*\S/uy;

/** Símbolos de otros lenguajes que en L son una palabra. */
const EN_PALABRAS = [
  ['&&', 'y'],
  ['||', 'o'],
  ['!', 'no'],
] as const;

/** Un texto entre comillas de imprenta. */
const ENTRE_COMILLAS = /[“«][^”»"\n\r]*[”»]/uy;

/** Lo que ponen los procesadores de texto y las páginas web en lugar de los símbolos del teclado. */
const DE_IMPRENTA = [
  ['−', '-'],
  ['–', '-'],
  ['—', '-'],
  ['×', '*'],
  ['÷', '/'],
  ['≤', '<='],
  ['≥', '>='],
  ['≠', '!='],
  ['→', '->'],
  ['…', '..'],
  ['“', '"'],
  ['”', '"'],
  ['«', '"'],
  ['»', '"'],
] as const;

/**
 * Lo que no encaja en ninguna regla. Si se sabe qué quería decir, sale también la ficha que tocaba: así el
 * analizador sintáctico sigue como si estuviera bien y de un fallo no salen tres errores.
 */
function leerLoQueNoEsDeL(texto: string, inicio: Posicion): Lectura {
  const en = inicio.indice;
  const hasta = (trozo: string): Tramo => ({ inicio, fin: avanzar(inicio, trozo) });

  const palabra = EN_PALABRAS.find(([simbolo]) => texto.startsWith(simbolo, en));
  if (palabra !== undefined) {
    const [simbolo, enL] = palabra;
    const tramo = hasta(simbolo);
    const regla = esBlanda(enL) ? 'palabra-blanda' : 'palabra-reservada';
    return {
      ficha: { clase: claseDe(regla, enL), lexema: enL, tramo, regla, valor: null },
      errores: [simboloDeOtroLenguaje(simbolo, enL, tramo)],
      fin: tramo.fin,
    };
  }
  const comillas = longitud(ENTRE_COMILLAS, texto, en);
  if (comillas > 0) {
    const lexema = texto.slice(en, en + comillas);
    const tramo = hasta(lexema);
    const valor = lexema.slice(1, -1);
    return {
      ficha: { clase: 'texto', lexema, tramo, regla: 'texto', valor },
      errores: [simboloDeImprenta(lexema, `"${valor}"`, tramo)],
      fin: tramo.fin,
    };
  }
  const imprenta = DE_IMPRENTA.find(([escrito]) => texto.startsWith(escrito, en));
  if (imprenta !== undefined) {
    const [escrito, simbolo] = imprenta;
    const tramo = hasta(escrito);
    const ficha = {
      clase: claseDe('simbolo', simbolo),
      lexema: simbolo,
      tramo,
      regla: 'simbolo',
      valor: null,
    } as const;
    return {
      ficha: simbolo === '"' ? null : ficha,
      errores: [simboloDeImprenta(escrito, simbolo, tramo)],
      fin: tramo.fin,
    };
  }
  const blancos = longitud(ESPACIO_RARO, texto, en);
  if (blancos > 0) {
    const tramo = hasta(texto.slice(en, en + blancos));
    return { ficha: null, errores: [espacioRaro(blancos, tramo)], fin: tramo.fin };
  }
  const corchetes = longitud(/[[\]]+/uy, texto, en);
  if (corchetes > 0) {
    const trozo = texto.slice(en, en + corchetes);
    const tramo = hasta(trozo);
    return { ficha: null, errores: [corchete(trozo, tramo)], fin: tramo.fin };
  }
  if (texto.startsWith("'", en)) {
    const tramo = hasta("'");
    return { ficha: null, errores: [comillaSimple(tramo)], fin: tramo.fin };
  }
  const suelto = String.fromCodePoint(texto.codePointAt(en) ?? 0);
  const trozo = texto.slice(en, en + Math.max(longitud(RESTO, texto, en), suelto.length));
  const tramo = hasta(trozo);
  return { ficha: null, errores: [caracterDesconocido(trozo, tramo)], fin: tramo.fin };
}

/** Un paso del analizador: salta los espacios y comentarios que haya y lee la ficha siguiente. */
export interface PasoLexico extends Lectura {
  /** Los espacios y comentarios que ha saltado; vacío si no había. */
  readonly saltado: Tramo;
  /** Las reglas que encajaban, con la ganadora la primera. */
  readonly candidatas: readonly Candidata[];
}

export function leerPaso(texto: string, desde: Posicion): PasoLexico {
  const blancos = longitud(SEPARACION, texto, desde.indice);
  const inicio = avanzar(desde, texto.slice(desde.indice, desde.indice + blancos));
  const saltado = { inicio: desde, fin: inicio };
  if (inicio.indice >= texto.length) {
    const ficha: Ficha = { clase: 'fin', lexema: '', tramo: tramoVacio(inicio), regla: null, valor: null };
    return { ficha, errores: [], fin: inicio, saltado, candidatas: [] };
  }
  const comentario = longitud(COMENTARIO_DE_C, texto, inicio.indice);
  if (comentario > 0) {
    const fin = avanzar(inicio, texto.slice(inicio.indice, inicio.indice + comentario));
    const escrito = texto.slice(inicio.indice, fin.indice);
    const sigue = longitud(ALGO_EN_LA_LINEA, texto, fin.indice) > 0;
    const errores = [comentarioDeC(escrito, { inicio, fin }, sigue)];
    return { ficha: null, errores, fin, saltado, candidatas: [] };
  }
  const posibles = candidatas(texto, inicio.indice);
  const [ganadora] = posibles;
  const lectura = ganadora === undefined ? leerLoQueNoEsDeL(texto, inicio) : leerFicha(ganadora, inicio);
  return { ...lectura, saltado, candidatas: posibles };
}

export interface ResultadoLexico {
  /** El programa normalizado a NFC. Las posiciones de todo lo demás se cuentan sobre este texto. */
  readonly texto: string;
  /** Terminan siempre con la ficha `fin`. */
  readonly fichas: readonly [Ficha, ...Ficha[]];
  readonly errores: readonly ErrorDeL[];
}

export function partirEnFichas(fuente: string): ResultadoLexico {
  const texto = fuente.normalize('NFC');
  const fichas: Ficha[] = [];
  const errores: ErrorDeL[] = [];
  let paso = leerPaso(texto, PRINCIPIO);
  while (paso.ficha?.clase !== 'fin') {
    if (paso.ficha !== null) fichas.push(paso.ficha);
    errores.push(...paso.errores);
    paso = leerPaso(texto, paso.fin);
  }
  const [primera, ...resto] = fichas;
  return {
    texto,
    fichas: primera === undefined ? [paso.ficha] : [primera, ...resto, paso.ficha],
    errores,
  };
}
