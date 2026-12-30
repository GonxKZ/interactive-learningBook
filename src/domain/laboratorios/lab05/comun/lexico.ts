/**
 * Análisis léxico de C23 y C++23: el texto partido en símbolos, cada uno con su posición.
 *
 * Es la primera fase de cualquier compilador ([lex.pptoken] en C++, §6.4 en C): agrupa los caracteres en
 * palabras reservadas, nombres, números, cadenas y signos, y descarta blancos y comentarios. De cada
 * símbolo se guarda dónde empieza y dónde acaba, para que un error o una pieza del árbol puedan señalar
 * el trozo exacto del texto.
 *
 * Simplificaciones: no hay preprocesador (una línea que empieza por `#` se señala y se salta), ni
 * literales de cadena «en bruto» (`R"(…)"`), ni nombres con caracteres universales (`é`).
 */
import { literal } from '#dominio/texto/marcado.ts';

export type Lenguaje = 'c' | 'cpp';

export type ClaseDeSimbolo = 'identificador' | 'palabra' | 'numero' | 'cadena' | 'caracter' | 'signo' | 'fin';

export interface Simbolo {
  readonly clase: ClaseDeSimbolo;
  readonly texto: string;
  /** Posición del primer carácter, contando desde 0. */
  readonly desde: number;
  /** Posición siguiente a la del último carácter. */
  readonly hasta: number;
}

/** Algo que no encaja, con el tramo del texto que lo provoca. */
export interface ErrorDeAnalisis {
  readonly mensaje: string;
  readonly desde: number;
  readonly hasta: number;
  /** Aquí no se lee: puede estar bien, y no se sabe. */
  readonly limite?: boolean;
}

export interface Tokenizacion {
  /** Termina siempre en un símbolo de clase `fin`, que marca el final del texto. */
  readonly simbolos: readonly Simbolo[];
  readonly errores: readonly ErrorDeAnalisis[];
}

/** Palabras reservadas de los dos lenguajes ([lex.key] en N4950 y §6.4.1 en N3220). */
const COMUNES = [
  'alignas',
  'alignof',
  'auto',
  'bool',
  'break',
  'case',
  'char',
  'const',
  'constexpr',
  'continue',
  'default',
  'do',
  'double',
  'else',
  'enum',
  'extern',
  'false',
  'float',
  'for',
  'goto',
  'if',
  'inline',
  'int',
  'long',
  'nullptr',
  'register',
  'return',
  'short',
  'signed',
  'sizeof',
  'static',
  'static_assert',
  'struct',
  'switch',
  'thread_local',
  'true',
  'typedef',
  'union',
  'unsigned',
  'void',
  'volatile',
  'while',
];

const SOLO_C = [
  'restrict',
  'typeof',
  'typeof_unqual',
  '_Alignas',
  '_Alignof',
  '_Atomic',
  '_BitInt',
  '_Bool',
  '_Complex',
  '_Decimal32',
  '_Decimal64',
  '_Decimal128',
  '_Generic',
  '_Imaginary',
  '_Noreturn',
  '_Static_assert',
  '_Thread_local',
];

const SOLO_CPP = [
  'asm',
  'catch',
  'char8_t',
  'char16_t',
  'char32_t',
  'class',
  'concept',
  'consteval',
  'constinit',
  'const_cast',
  'co_await',
  'co_return',
  'co_yield',
  'decltype',
  'delete',
  'dynamic_cast',
  'explicit',
  'export',
  'friend',
  'mutable',
  'namespace',
  'new',
  'noexcept',
  'operator',
  'private',
  'protected',
  'public',
  'reinterpret_cast',
  'requires',
  'static_cast',
  'template',
  'this',
  'throw',
  'try',
  'typeid',
  'typename',
  'using',
  'virtual',
  'wchar_t',
];

/** En C++ son palabras y en C son tipos que da una cabecera. */
const DE_CABECERA: ReadonlySet<string> = new Set(['char8_t', 'char16_t', 'char32_t', 'wchar_t']);

const PALABRAS: Readonly<Record<Lenguaje, ReadonlySet<string>>> = {
  c: new Set([...COMUNES, ...SOLO_C]),
  cpp: new Set([...COMUNES, ...SOLO_CPP]),
};

/** ¿Es una palabra del otro lenguaje? En este es un nombre como otro cualquiera. */
export const esDelOtro = (palabra: string, lenguaje: Lenguaje): boolean =>
  (lenguaje === 'c' ? SOLO_CPP : SOLO_C).includes(palabra) && !DE_CABECERA.has(palabra);

/** Signos de más de un carácter, de más largo a más corto: siempre gana el más largo ([lex.pptoken] ¶3). */
const SIGNOS_LARGOS = [
  '...',
  '->*',
  '<=>',
  '<<=',
  '>>=',
  '::',
  '->',
  '++',
  '--',
  '<<',
  '>>',
  '<=',
  '>=',
  '==',
  '!=',
  '&&',
  '||',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '&=',
  '|=',
  '^=',
  '.*',
  '##',
];

const SIGNOS_SUELTOS = '{}[]();:,.?*&+-~!/%<>^|=#';

/** Un nombre: letras de cualquier alfabeto, cifras y `_`, sin empezar por cifra ([lex.name] ¶1). */
const NOMBRE = /^[\p{XID_Start}_]\p{XID_Continue}*/u;
const LETRA_O_CIFRA = /[A-Za-z0-9_]/u;
const CIFRA = /[0-9]/u;
const BLANCO = /\s/u;
const ENTERO = /^(?:0[xX][\da-fA-F](?:'?[\da-fA-F])*|0[bB][01](?:'?[01])*|0(?:'?[0-7])*|[1-9](?:'?\d)*)/u;
const CON_COMA =
  /^(?:(?:\d(?:'?\d)*\.(?:\d(?:'?\d)*)?|\.\d(?:'?\d)*)(?:[eE][+-]?\d(?:'?\d)*)?|\d(?:'?\d)*[eE][+-]?\d(?:'?\d)*|0[xX](?:[\da-fA-F](?:'?[\da-fA-F])*\.?(?:[\da-fA-F](?:'?[\da-fA-F])*)?|\.[\da-fA-F](?:'?[\da-fA-F])*)[pP][+-]?\d(?:'?\d)*)/u;
/** Lo que puede ir pegado detrás de un número ([lex.icon], [lex.fcon]; N3220 §6.4.4.1 y §6.4.4.2). */
const SUFIJO_DE_ENTERO: Readonly<Record<Lenguaje, RegExp>> = {
  cpp: /^(?:[uU](?:l|L|ll|LL|z|Z)?|(?:l|L|ll|LL|z|Z)[uU]?)?$/u,
  c: /^(?:[uU](?:l|L|ll|LL|wb|WB)?|(?:l|L|ll|LL|wb|WB)[uU]?)?$/u,
};
const SUFIJO_CON_COMA: Readonly<Record<Lenguaje, RegExp>> = {
  cpp: /^(?:[fFlL]|[fF](?:16|32|64|128)|bf16|BF16)?$/u,
  c: /^(?:[fFlL]|d[fdl]|D[FDL])?$/u,
};
/** Prefijos de los literales de carácter y de cadena: `u8"…"`, `L'…'`. */
const PREFIJO_DE_LITERAL = /^(?:u8|u|U|L)(?=["'])/u;

/** Línea y columna de una posición, las dos desde 1, como las dan los compiladores. */
export function lineaYColumna(texto: string, posicion: number): { linea: number; columna: number } {
  const antes = texto.slice(0, posicion);
  const saltos = antes.split('\n');
  return { linea: saltos.length, columna: (saltos.at(-1)?.length ?? 0) + 1 };
}

/** Hasta dónde llega un número que empieza en `desde`: cifras, letras, separadores, puntos y exponentes. */
function finDeNumero(texto: string, desde: number): number {
  let posicion = desde;
  while (posicion < texto.length) {
    const caracter = texto.charAt(posicion);
    const anterior = texto.charAt(posicion - 1).toLowerCase();
    const esExponente = (caracter === '+' || caracter === '-') && (anterior === 'e' || anterior === 'p');
    const esSeparador = caracter === "'" && LETRA_O_CIFRA.test(texto.charAt(posicion + 1));
    if (!(LETRA_O_CIFRA.test(caracter) || caracter === '.' || esExponente || esSeparador)) break;
    posicion += 1;
  }
  return posicion;
}

/** Hasta dónde llega un literal entre `comilla`s, o -1 si no se cierra en la misma línea. */
function finDeLiteral(texto: string, desde: number, comilla: string): number {
  let posicion = desde;
  while (posicion < texto.length) {
    const caracter = texto.charAt(posicion);
    if (caracter === '\\') posicion += 2;
    else if (caracter === comilla) return posicion + 1;
    else if (caracter === '\n') return -1;
    else posicion += 1;
  }
  return -1;
}

/** Qué tiene de malo un número, o `null` si está bien escrito. */
function falloDeNumero(texto: string, lenguaje: Lenguaje): string | null {
  const conComa = CON_COMA.exec(texto)?.[0];
  const numero = conComa ?? ENTERO.exec(texto)?.[0] ?? '';
  const sufijo = texto.slice(numero.length);
  if ((conComa === undefined ? SUFIJO_DE_ENTERO : SUFIJO_CON_COMA)[lenguaje].test(sufijo)) return null;
  if (/^0\d+$/u.test(texto)) {
    return `\`${texto}\` empieza por 0, así que está en octal, y en octal solo hay cifras del 0 al 7.`;
  }
  return `\`${texto}\` no es un número: detrás de \`${numero}\` no puede ir \`${sufijo}\`.`;
}

const finDeLinea = (texto: string, desde: number): number => {
  const salto = texto.indexOf('\n', desde);
  return salto === -1 ? texto.length : salto;
};

/** ¿Empieza una línea en `posicion`, sin contar los blancos que la preceden? */
function alPrincipioDeLinea(texto: string, posicion: number): boolean {
  const antes = texto.slice(texto.lastIndexOf('\n', posicion - 1) + 1, posicion);
  return antes.trim() === '';
}

export function tokenizar(texto: string, lenguaje: Lenguaje): Tokenizacion {
  const simbolos: Simbolo[] = [];
  const errores: ErrorDeAnalisis[] = [];
  const palabras = PALABRAS[lenguaje];
  const anadir = (clase: ClaseDeSimbolo, desde: number, hasta: number): void => {
    simbolos.push({ clase, texto: texto.slice(desde, hasta), desde, hasta });
  };
  let posicion = 0;

  while (posicion < texto.length) {
    const caracter = texto.charAt(posicion);
    const resto = texto.slice(posicion);
    const nombre = NOMBRE.exec(resto)?.[0];
    if (BLANCO.test(caracter)) {
      posicion += 1;
    } else if (resto.startsWith('//')) {
      posicion = finDeLinea(texto, posicion);
    } else if (resto.startsWith('/*')) {
      const cierre = texto.indexOf('*/', posicion + 2);
      if (cierre === -1) {
        errores.push({
          mensaje: 'Este comentario no se cierra: falta «*/».',
          desde: posicion,
          hasta: texto.length,
        });
        posicion = texto.length;
      } else posicion = cierre + 2;
    } else if (caracter === '#' && alPrincipioDeLinea(texto, posicion)) {
      const fin = finDeLinea(texto, posicion);
      errores.push({
        mensaje:
          'Las líneas que empiezan por «#» son del preprocesador, que actúa antes que el compilador: aquí no se leen.',
        desde: posicion,
        hasta: fin,
        limite: true,
      });
      posicion = fin;
    } else if (PREFIJO_DE_LITERAL.test(resto) || caracter === '"' || caracter === "'") {
      posicion = leerLiteral(texto, posicion, anadir, errores);
    } else if (nombre !== undefined) {
      anadir(palabras.has(nombre) ? 'palabra' : 'identificador', posicion, posicion + nombre.length);
      posicion += nombre.length;
    } else if (CIFRA.test(caracter) || (caracter === '.' && CIFRA.test(texto.charAt(posicion + 1)))) {
      const fin = finDeNumero(texto, posicion);
      anadir('numero', posicion, fin);
      const mensaje = falloDeNumero(texto.slice(posicion, fin), lenguaje);
      if (mensaje !== null) errores.push({ mensaje, desde: posicion, hasta: fin });
      posicion = fin;
    } else {
      const largo = SIGNOS_LARGOS.find((signo) => resto.startsWith(signo));
      if (largo !== undefined) {
        anadir('signo', posicion, posicion + largo.length);
        posicion += largo.length;
      } else if (SIGNOS_SUELTOS.includes(caracter)) {
        anadir('signo', posicion, posicion + 1);
        posicion += 1;
      } else {
        const [entero = caracter] = resto;
        errores.push({
          mensaje: `El carácter «${literal(entero)}» no forma parte de C ni de C++.`,
          desde: posicion,
          hasta: posicion + entero.length,
        });
        posicion += entero.length;
      }
    }
  }
  anadir('fin', texto.length, texto.length);
  return { simbolos, errores };
}

/** Lee una cadena o un carácter, con su prefijo si lo tiene. Devuelve dónde sigue el texto. */
function leerLiteral(
  texto: string,
  desde: number,
  anadir: (clase: ClaseDeSimbolo, desde: number, hasta: number) => void,
  errores: ErrorDeAnalisis[],
): number {
  const prefijo = PREFIJO_DE_LITERAL.exec(texto.slice(desde))?.[0] ?? '';
  const comilla = texto.charAt(desde + prefijo.length);
  const fin = finDeLiteral(texto, desde + prefijo.length + 1, comilla);
  const esCadena = comilla === '"';
  if (fin === -1) {
    const hasta = finDeLinea(texto, desde);
    errores.push({
      mensaje: esCadena
        ? 'Esta cadena no se cierra: falta la comilla doble final.'
        : 'Este carácter no se cierra: falta la comilla simple final.',
      desde,
      hasta,
    });
    return hasta;
  }
  anadir(esCadena ? 'cadena' : 'caracter', desde, fin);
  return fin;
}
