/**
 * LLVM IR como datos: módulos, funciones, bloques e instrucciones, y cómo se escriben.
 *
 * Cada instrucción recuerda de qué nodo del programa sale y para qué está, que es lo que enseña el instrumento.
 */

export interface InstruccionDeIr {
  /** Como se escribe, sin la sangría. */
  readonly texto: string;
  /** El registro en el que deja su resultado, con su `%`; `null` si no deja ninguno. */
  readonly define: string | null;
  /** El nodo del programa del que sale. */
  readonly nodo: number;
  /** Qué hace y por qué está ahí. */
  readonly glosa: string;
}

export interface BloqueDeIr {
  /** `null` en el primero de cada función, que no la necesita: nadie salta a él. */
  readonly etiqueta: string | null;
  readonly instrucciones: readonly InstruccionDeIr[];
}

export interface FuncionDeIr {
  /** Con su `@`. */
  readonly nombre: string;
  /** Lo que hay antes de la llave que abre el cuerpo. */
  readonly cabecera: string;
  /** El nodo de la función, o el de la declaración cuyo valor calcula. */
  readonly nodo: number;
  /** Los huecos de las variables, que van juntos al principio, y después el resto del código. */
  readonly bloques: readonly BloqueDeIr[];
}

export interface ModuloDeIr {
  /** Las estructuras del programa que se usan. */
  readonly tipos: readonly string[];
  readonly globales: readonly string[];
  readonly textos: readonly string[];
  readonly funciones: readonly FuncionDeIr[];
  /** Las tablas en las que el anfitrión busca lo que puede llamar. */
  readonly entradas: readonly string[];
}

const SIN_COMILLAS = /^[$.A-Z_a-z][\w$.]*$/u;

/** El nombre de algo del módulo (`@`) o de la función (`%`). Con letras de fuera de ASCII va entre comillas. */
export const nombreDeIr = (signo: '@' | '%', nombre: string): string =>
  SIN_COMILLAS.test(nombre) ? `${signo}${nombre}` : `${signo}"${nombre}"`;

/** Los registros y los bloques que nombra una instrucción. */
export const nombresLocales = (texto: string): readonly string[] =>
  Array.from(texto.matchAll(/%(?:"[^"]*"|[\w$.]+)/gu), ([nombre]) => nombre);

/** Los bytes UTF-8 de un texto. */
export function* enUtf8(texto: string): Generator<number> {
  for (const letra of texto) {
    const escalar = letra.codePointAt(0) ?? 0;
    const seis = (cuantos: number): number => 0x80 | ((escalar >> (6 * cuantos)) & 0x3f);
    if (escalar < 0x80) yield escalar;
    else if (escalar < 0x800) yield* [0xc0 | (escalar >> 6), seis(0)];
    else if (escalar < 0x1_0000) yield* [0xe0 | (escalar >> 12), seis(1), seis(0)];
    else yield* [0xf0 | (escalar >> 18), seis(2), seis(1), seis(0)];
  }
}

/** Un texto como constante: su longitud en bytes y, detrás, los bytes. */
export function constanteDeTexto(texto: string): string {
  const bytes = Array.from(enUtf8(texto));
  const escritos = bytes.map((byte) =>
    byte >= 0x20 && byte < 0x7f && byte !== 0x22 && byte !== 0x5c
      ? String.fromCharCode(byte)
      : `\\${byte.toString(16).toUpperCase().padStart(2, '0')}`,
  );
  const tipo = `[${bytes.length} x i8]`;
  return `{ i64, ${tipo} } { i64 ${bytes.length}, ${tipo} c"${escritos.join('')}" }`;
}

/**
 * Un `double` como constante. LLVM pide que un número con punto se pueda escribir exacto en binario. Los que
 * no, como `0.1`, se dan con sus 64 bits en hexadecimal.
 */
export function constanteReal(valor: number): string {
  const sonPocasCifras = Math.abs(valor) < 100_000 && Number.isInteger(valor * 1024);
  if (sonPocasCifras && !Object.is(valor, -0)) return Number.isInteger(valor) ? `${valor}.0` : String(valor);
  const bits = new DataView(new ArrayBuffer(8));
  bits.setFloat64(0, valor);
  return `0x${bits.getBigUint64(0).toString(16).toUpperCase().padStart(16, '0')}`;
}

export function escribirFuncionDeIr({ cabecera, bloques }: FuncionDeIr): string {
  const lineas = bloques.flatMap(({ etiqueta, instrucciones }) => [
    ...(etiqueta === null ? [] : [`${etiqueta}:`]),
    ...instrucciones.map(({ texto }) => `  ${texto}`),
  ]);
  return [`${cabecera} {`, ...lineas, '}'].join('\n');
}

/** Solo lo que sale del programa. Para compilarlo hace falta poner delante `PRELUDIO_DE_IR`. */
export function escribirModuloDeIr({ tipos, globales, textos, funciones, entradas }: ModuloDeIr): string {
  const partes = [
    tipos.join('\n'),
    globales.join('\n'),
    textos.join('\n'),
    ...funciones.map(escribirFuncionDeIr),
    entradas.join('\n'),
  ];
  return partes.filter((parte) => parte !== '').join('\n\n');
}
