/**
 * Analizador léxico de L: parte el texto en fichas.
 *
 * En cada posición prueba todas las reglas. Gana la que cubre más texto y, si dos cubren lo mismo, la que
 * está antes en la lista. Con eso `sino` es una palabra reservada, `sinónimo` un nombre y `..` un símbolo.
 */
import {
  caracterDesconocido,
  caracterInvisible,
  ceroDelante,
  comentarioDeC,
  comentarioSinCerrar,
  comillaSimple,
  corchete,
  enteroDemasiadoGrande,
  enteroEnOtraBase,
  escapeDesconocido,
  espacioRaro,
  exponenteSinCifras,
  guionBajoSuelto,
  letraDeOtroAlfabeto,
  numeroConLetras,
  realIncompleto,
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
import { PARECIDAS, conLetrasDeL, primeraParecida } from './parecidas.ts';
import { PRINCIPIO, bytesDeEscalar, tramoVacio, type Posicion, type Tramo } from './posicion.ts';

const MAYOR_ENT = 9_223_372_036_854_775_807n;

const LETRA = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ_';
const NOMBRE = new RegExp(`[${LETRA}][${LETRA}0-9]*`, 'uy');
const CIFRAS = String.raw`[0-9][0-9_]*`;
const ENTERO = new RegExp(CIFRAS, 'uy');
/** El exponente admite que falten sus cifras: `2.5e` es un número mal escrito, y no un número y un nombre. */
const REAL = new RegExp(String.raw`${CIFRAS}\.${CIFRAS}(?:[eE][+-]?[0-9]+|[eE][+-]?(?![${LETRA}]))?`, 'uy');
const TEXTO = /"(?:\\[^\n\r]|[^"\\\n\r])*(?:"|\\?)/uy;
/** Al principio puede haber una marca de orden de bytes: la ponen algunos editores y no es del programa. */
const SEPARACION = /(?:^\uFEFF|[ \t\n\r]+|#[^\n\r]*)+/uy;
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
  /** Si se ha perdido algo que no se sabe qué era. A la sintaxis le faltará, y se quejará por eso. */
  readonly hueco: boolean;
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

/** Un texto que empieza con `"` y se cierra con una comilla de imprenta. */
const CIERRE_DE_IMPRENTA = /^"[^“”«»]*[”»]/u;

function fichaDeTexto(lexema: string, tramo: Tramo): readonly [string, readonly ErrorDeL[]] {
  if (!estaCerrado(lexema) && CIERRE_DE_IMPRENTA.test(lexema)) {
    const comilla = lexema.slice(-1);
    const sinElla = avanzar(tramo.inicio, lexema.slice(0, -1));
    return [lexema.slice(1, -1), [simboloDeImprenta(comilla, '"', { inicio: sinElla, fin: tramo.fin })]];
  }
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
 * A un texto sin cerrar no se le deja tragarse lo que va detrás. Si hay una comilla de imprenta, acaba en
 * ella. Si no, se le quita el `);` del final de su línea: casi siempre lo que falta es la comilla de justo
 * antes, y así el resto del programa se lee como si estuviera.
 */
function recortar(lexema: string): string {
  if (estaCerrado(lexema)) return lexema;
  const deImprenta = CIERRE_DE_IMPRENTA.exec(lexema);
  if (deImprenta !== null) return deImprenta[0];
  // Se mira desde el final. Una expresión regular probaría desde cada `)`, y con miles tardaría segundos.
  let hasta = lexema.length;
  const retroceder = (sobra: RegExp): void => {
    while (hasta > 1 && sobra.test(lexema.charAt(hasta - 1))) hasta -= 1;
  };
  retroceder(/[\s)}]/u);
  if (lexema.charAt(hasta - 1) !== ';') return lexema;
  hasta -= 1;
  retroceder(/\)/u);
  return lexema.slice(0, hasta);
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
  return {
    ficha: { clase: claseDe(regla, lexema), lexema, tramo, regla, valor },
    errores,
    fin,
    // Un texto sin cerrar puede haberse tragado la llave o el paréntesis que venían detrás.
    hueco: regla === 'texto' && !estaCerrado(lexema) && !CIERRE_DE_IMPRENTA.test(lexema),
  };
}

/** Los comentarios de C, enteros. En L ni `//` ni la barra con el asterisco pueden salir en un programa bueno. */
const COMENTARIO_DE_C = /\/\/[^\n\r]*|\/\*.*?\*\//suy;
/** El que no se cierra ocupa solo su línea. Si llegara hasta el final, se llevaría el programa entero. */
const COMENTARIO_SIN_CERRAR = /\/\*[^\n\r]*/uy;
const ALGO_EN_LA_LINEA = /[^\S\n]*\S/uy;
const ACABA_UN_VALOR = new RegExp(`[${LETRA}0-9)]`, 'u');

/** Si lo último que hay delante, sin contar los espacios, puede ser el final de un valor. */
function vaDetrasDeUnValor(texto: string, indice: number): boolean {
  let ultimo = indice - 1;
  while (texto.charAt(ultimo) === ' ' || texto.charAt(ultimo) === '\t') ultimo -= 1;
  return ACABA_UN_VALOR.test(texto.charAt(ultimo));
}

function leerComentarioDeC(texto: string, inicio: Posicion): Lectura | null {
  const cerrado = longitud(COMENTARIO_DE_C, texto, inicio.indice);
  const largo = cerrado > 0 ? cerrado : longitud(COMENTARIO_SIN_CERRAR, texto, inicio.indice);
  if (largo === 0) return null;
  const escrito = texto.slice(inicio.indice, inicio.indice + largo);
  const fin = avanzar(inicio, escrito);
  const tramo = { inicio, fin };
  const sigue = longitud(ALGO_EN_LA_LINEA, texto, fin.indice) > 0;
  // En `7 // 2;` se ha quedado dentro el `;`, y quizá no era un comentario.
  const divide = /^\/\/.*;\s*$/u.test(escrito) && vaDetrasDeUnValor(texto, inicio.indice);
  const error = cerrado > 0 ? comentarioDeC(escrito, tramo, { sigue, divide }) : comentarioSinCerrar(tramo);
  return { ficha: null, errores: [error], fin, hueco: divide };
}

// Los números de otros lenguajes

const EN_OTRA_BASE = new RegExp(
  `(?:0[xX]_*[0-9A-Fa-f][0-9A-Fa-f_]*|0[bB]_*[01][01_]*|0[oO]_*[0-7][0-7_]*)(?![${LETRA}0-9])`,
  'uy',
);
const SIN_PUNTO = new RegExp(`${CIFRAS}[eE][+-]?[0-9]+(?![${LETRA}0-9])`, 'uy');
/** Detrás de un nombre, de un número o de algo que se cierra, el punto lee un campo. */
const SIN_PARTE_ENTERA = new RegExp(
  String.raw`(?<![${LETRA}0-9)}\].])\.[0-9][0-9_]*(?:[eE][+-]?[0-9]+)?(?![${LETRA}0-9])`,
  'uy',
);
const SIN_DECIMALES = new RegExp(String.raw`${CIFRAS}\.(?![${LETRA}0-9.])`, 'uy');
const LETRAS_PEGADAS = new RegExp(`[${LETRA}][${LETRA}0-9]*`, 'uy');

/**
 * Los números que otros lenguajes admiten y L no. Se leen enteros, porque partidos darían un error de sintaxis
 * que no dice lo que pasa: `1e5` sería un número y un nombre.
 */
function leerNumeroDeFuera(texto: string, inicio: Posicion): Lectura | null {
  const en = inicio.indice;
  if (!/[0-9.]/u.test(texto.charAt(en))) return null;
  const leer = (
    largo: number,
    clase: 'entero' | 'real',
    valor: string | number,
    queja: (lexema: string, tramo: Tramo) => ErrorDeL,
  ): Lectura => {
    const lexema = texto.slice(en, en + largo);
    const tramo = { inicio, fin: avanzar(inicio, lexema) };
    const ficha = { clase, lexema, tramo, regla: clase, valor };
    return { ficha, errores: [queja(lexema, tramo)], fin: tramo.fin, hueco: false };
  };

  const otraBase = longitud(EN_OTRA_BASE, texto, en);
  if (otraBase > 0) {
    const entero = BigInt(sinGuiones(texto.slice(en, en + otraBase)));
    const enDecimal = entero <= MAYOR_ENT ? String(entero) : null;
    return leer(otraBase, 'entero', enDecimal ?? '0', (lexema, tramo) =>
      enteroEnOtraBase(lexema, enDecimal, tramo),
    );
  }
  for (const [patron, completar] of [
    [SIN_PUNTO, (lexema: string) => lexema.replace(/[eE]/u, '.0e')],
    [SIN_PARTE_ENTERA, (lexema: string) => `0${lexema}`],
    [SIN_DECIMALES, (lexema: string) => `${lexema}0`],
  ] as const) {
    const largo = longitud(patron, texto, en);
    if (largo > 0) {
      const completo = completar(texto.slice(en, en + largo));
      return leer(largo, 'real', Number(sinGuiones(completo)), (lexema, tramo) =>
        realIncompleto(lexema, completo, tramo),
      );
    }
  }
  const deReal = longitud(REAL, texto, en);
  const cifras = Math.max(deReal, longitud(ENTERO, texto, en));
  const letras = cifras === 0 ? 0 : longitud(LETRAS_PEGADAS, texto, en + cifras);
  if (letras === 0) return null;
  const numero = texto.slice(en, en + cifras);
  const pegadas = texto.slice(en + cifras, en + cifras + letras);
  const limpio = sinGuiones(numero);
  return leer(
    cifras + letras,
    deReal > 0 ? 'real' : 'entero',
    deReal > 0 ? Number.parseFloat(limpio) : limpio,
    (lexema, tramo) => numeroConLetras(lexema, numero, pegadas, tramo),
  );
}

// Las letras y los símbolos que parecen de L

/** Si detrás hay otra letra que L no tiene, la palabra está escrita entera en ese alfabeto y no se confunde. */
const CON_PARECIDAS = new RegExp(
  String.raw`[${LETRA}0-9]*[${PARECIDAS}][${LETRA}0-9${PARECIDAS}]*(?![\p{L}0-9_])`,
  'uy',
);

/** Una palabra o un símbolo con alguna letra que parece de L y es de otro alfabeto. Sale la ficha que tocaba. */
function leerParecida(texto: string, inicio: Posicion): Lectura | null {
  const en = inicio.indice;
  const largo = longitud(CON_PARECIDAS, texto, en);
  if (largo === 0) return null;
  const [candidata] = candidatas(conLetrasDeL(texto.slice(en, en + largo)), 0);
  if (candidata === undefined || candidata.regla === 'texto') return null;
  const escrita = texto.slice(en, en + candidata.lexema.length);
  const otra = primeraParecida(escrita);
  if (otra === null) return null;
  const { ficha } = leerFicha(candidata, inicio);
  const fin = avanzar(inicio, escrita);
  const tramo = { inicio, fin };
  const error =
    candidata.regla === 'simbolo'
      ? simboloDeImprenta(escrita, candidata.lexema, tramo)
      : letraDeOtroAlfabeto(otra, candidata.lexema, tramo);
  return { ficha: ficha === null ? null : { ...ficha, tramo }, errores: [error], fin, hueco: false };
}

/** Símbolos de otros lenguajes que en L son una palabra. */
const EN_PALABRAS = [
  ['&&', 'y'],
  ['||', 'o'],
  ['!', 'no'],
] as const;

/** Un texto entre comillas de imprenta. */
const ENTRE_COMILLAS = /[“«\uFF02][^“”«»\uFF02"\n\r]*[”»\uFF02]/uy;

/** Un texto que empieza por una comilla de imprenta y acaba con la del teclado. */
const ABRE_DE_IMPRENTA = /[“«\uFF02][^“”«»\uFF02"\n\r;]*"/uy;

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
  ['\uFF02', '"'],
] as const;

/** Lo que se mira como mucho para encontrar el corchete que cierra otro. */
const LARGO_DE_LISTA = 200;

/** Lo que va de un corchete al que lo cierra, si está en la misma línea. Si no, los corchetes seguidos. */
function entreCorchetes(texto: string, en: number): string {
  let abiertos = 0;
  for (const { 0: letra, index } of texto.slice(en, en + LARGO_DE_LISTA).matchAll(/[[\]\n\r]/gu)) {
    if (letra === '[') abiertos += 1;
    else if (letra === ']' && abiertos > 0) abiertos -= 1;
    else break;
    if (abiertos === 0) return texto.slice(en, en + index + 1);
  }
  return texto.slice(en, en + longitud(/\[+|\]+/uy, texto, en));
}

/** Los que no dibujan nada: los de control, los que solo dan órdenes al que dibuja y las tildes sueltas. */
const INVISIBLES = /(?:(?!\s)[\p{C}\p{M}])+/uy;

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
      hueco: false,
    };
  }
  const deTexto = (lexema: string, queja: (valor: string, tramo: Tramo) => ErrorDeL): Lectura => {
    const tramo = hasta(lexema);
    const valor = lexema.slice(1, -1);
    return {
      ficha: { clase: 'texto', lexema, tramo, regla: 'texto', valor },
      errores: [queja(valor, tramo)],
      fin: tramo.fin,
      hueco: false,
    };
  };
  const comillas = longitud(ENTRE_COMILLAS, texto, en);
  if (comillas > 0) {
    const lexema = texto.slice(en, en + comillas);
    return deTexto(lexema, (valor, tramo) => simboloDeImprenta(lexema, `"${valor}"`, tramo));
  }
  const mezcladas = longitud(ABRE_DE_IMPRENTA, texto, en);
  if (mezcladas > 0) {
    // Se cierra bien, así que lo único que hay que cambiar es la primera.
    const abre = texto.charAt(en);
    return deTexto(texto.slice(en, en + mezcladas), () => simboloDeImprenta(abre, '"', hasta(abre)));
  }
  const simples = longitud(/'[^'\n\r]*'/uy, texto, en);
  if (simples > 0) return deTexto(texto.slice(en, en + simples), comillaSimple);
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
      hueco: simbolo === '"',
    };
  }
  const sinFicha = (trozo: string, queja: (tramo: Tramo) => ErrorDeL, hueco: boolean): Lectura => {
    const tramo = hasta(trozo);
    return { ficha: null, errores: [queja(tramo)], fin: tramo.fin, hueco };
  };
  const blancos = longitud(ESPACIO_RARO, texto, en);
  if (blancos > 0) {
    return sinFicha(texto.slice(en, en + blancos), (tramo) => espacioRaro(blancos, tramo), false);
  }
  const invisibles = longitud(INVISIBLES, texto, en);
  if (invisibles > 0) {
    const trozo = texto.slice(en, en + invisibles);
    return sinFicha(trozo, (tramo) => caracterInvisible(trozo, tramo), false);
  }
  if (texto.startsWith('[', en) || texto.startsWith(']', en)) {
    const trozo = entreCorchetes(texto, en);
    return sinFicha(trozo, (tramo) => corchete(trozo, tramo), true);
  }
  if (texto.startsWith("'", en)) return sinFicha("'", (tramo) => comillaSimple(null, tramo), true);
  const suelto = String.fromCodePoint(texto.codePointAt(en) ?? 0);
  const trozo = texto.slice(en, en + Math.max(longitud(RESTO, texto, en), suelto.length));
  return sinFicha(trozo, (tramo) => caracterDesconocido(trozo, tramo), true);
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
    return { ficha, errores: [], fin: inicio, hueco: false, saltado, candidatas: [] };
  }
  const deFuera =
    leerComentarioDeC(texto, inicio) ?? leerParecida(texto, inicio) ?? leerNumeroDeFuera(texto, inicio);
  if (deFuera !== null) return { ...deFuera, saltado, candidatas: [] };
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
  /** Los sitios donde se ha perdido algo: lo que falta ahí no es culpa de la sintaxis. */
  readonly huecos: readonly Tramo[];
}

export function partirEnFichas(fuente: string): ResultadoLexico {
  const texto = fuente.normalize('NFC');
  const fichas: Ficha[] = [];
  const errores: ErrorDeL[] = [];
  const huecos: Tramo[] = [];
  let paso = leerPaso(texto, PRINCIPIO);
  while (paso.ficha?.clase !== 'fin') {
    if (paso.ficha !== null) fichas.push(paso.ficha);
    errores.push(...paso.errores);
    if (paso.hueco) huecos.push({ inicio: paso.saltado.fin, fin: paso.fin });
    paso = leerPaso(texto, paso.fin);
  }
  const [primera, ...resto] = fichas;
  return {
    texto,
    fichas: primera === undefined ? [paso.ficha] : [primera, ...resto, paso.ficha],
    errores,
    huecos,
  };
}
