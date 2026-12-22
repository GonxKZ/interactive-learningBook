/**
 * Las instrucciones de WebAssembly que usa L, con su texto y sus bytes, y cómo se junta un módulo.
 *
 * El formato es el de la especificación de WebAssembly. Los enteros van en LEB128: siete bits por byte y el
 * octavo dice si queda más.
 */
import { en } from '../tablas.ts';

export type TipoWasm = 'i32' | 'i64' | 'f64';
const BYTE_DE_TIPO = { i32: 0x7f, i64: 0x7e, f64: 0x7c } as const;

export interface FirmaWasm {
  readonly parametros: readonly TipoWasm[];
  readonly resultado: TipoWasm | null;
}

export interface InstruccionWasm {
  /** Como se escribe en el formato de texto: `local.get $n`. */
  readonly texto: string;
  readonly bytes: readonly number[];
}

/** Un número sin signo en LEB128. */
export function* sinSigno(numero: number): Generator<number> {
  let queda = numero;
  while (queda >= 0x80) {
    yield (queda % 0x80) + 0x80;
    queda = Math.floor(queda / 0x80);
  }
  yield queda;
}
/** Un entero con signo en LEB128. */
export function* conSigno(numero: bigint): Generator<number> {
  let queda = numero;
  for (;;) {
    const siete = Number(BigInt.asUintN(7, queda));
    queda >>= 7n;
    // Se puede parar cuando el resto son copias del bit de signo que ya se ha escrito.
    const acaba = (queda === 0n && siete < 0x40) || (queda === -1n && siete >= 0x40);
    yield acaba ? siete : siete + 0x80;
    if (acaba) return;
  }
}
function real(valor: number): readonly number[] {
  const vista = new DataView(new ArrayBuffer(8));
  vista.setFloat64(0, valor, true);
  return Array.from({ length: 8 }, (_, i) => vista.getUint8(i));
}

// Las que no llevan nada detrás
const SENCILLAS = {
  unreachable: 0x00,
  else: 0x05,
  end: 0x0b,
  return: 0x0f,
  drop: 0x1a,
  select: 0x1b,
  'i32.eqz': 0x45,
  'i32.eq': 0x46,
  'i32.ne': 0x47,
  'i32.lt_u': 0x49,
  'i32.gt_u': 0x4b,
  'i32.ge_u': 0x4f,
  'i64.eqz': 0x50,
  'i64.eq': 0x51,
  'i64.ne': 0x52,
  'i64.lt_s': 0x53,
  'i64.gt_s': 0x55,
  'i64.le_s': 0x57,
  'i64.ge_s': 0x59,
  'f64.eq': 0x61,
  'f64.ne': 0x62,
  'f64.lt': 0x63,
  'f64.gt': 0x64,
  'f64.le': 0x65,
  'f64.ge': 0x66,
  'i32.add': 0x6a,
  'i32.sub': 0x6b,
  'i32.mul': 0x6c,
  'i32.and': 0x71,
  'i32.or': 0x72,
  'i32.shr_u': 0x76,
  'i64.add': 0x7c,
  'i64.sub': 0x7d,
  'i64.mul': 0x7e,
  'i64.div_s': 0x7f,
  'i64.rem_s': 0x81,
  'i64.and': 0x83,
  'i64.xor': 0x85,
  'f64.abs': 0x99,
  'f64.neg': 0x9a,
  'f64.floor': 0x9c,
  'f64.sqrt': 0x9f,
  'f64.add': 0xa0,
  'f64.sub': 0xa1,
  'f64.mul': 0xa2,
  'f64.div': 0xa3,
  'f64.min': 0xa4,
  'f64.max': 0xa5,
  'i64.trunc_f64_s': 0xb0,
  'f32.demote_f64': 0xb6,
  'f64.convert_i64_s': 0xb9,
  'f64.promote_f32': 0xbb,
} as const;
export type Sencilla = keyof typeof SENCILLAS;
export const sencilla = (texto: Sencilla): InstruccionWasm => ({ texto, bytes: [SENCILLAS[texto]] });

// Las que llevan algo

const conNumero = (texto: string, byte: number, numero: number): InstruccionWasm => ({
  texto,
  bytes: [byte, ...sinSigno(numero)],
});
export const constanteI32 = (valor: number): InstruccionWasm => ({
  texto: `i32.const ${valor}`,
  bytes: [0x41, ...conSigno(BigInt(valor))],
});
export const constanteI64 = (valor: bigint): InstruccionWasm => ({
  texto: `i64.const ${valor}`,
  bytes: [0x42, ...conSigno(valor)],
});
export const constanteF64 = (valor: number): InstruccionWasm => ({
  texto: `f64.const ${Object.is(valor, -0) ? '-0' : String(valor)}`,
  bytes: [0x44, ...real(valor)],
});
export const leeLocal = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`local.get $${nombre}`, 0x20, lugar);
export const cambiaLocal = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`local.set $${nombre}`, 0x21, lugar);
/** La cambia y deja el valor en la pila. */
export const pasaPorLocal = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`local.tee $${nombre}`, 0x22, lugar);
export const leeGlobal = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`global.get $${nombre}`, 0x23, lugar);
export const cambiaGlobal = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`global.set $${nombre}`, 0x24, lugar);
export const llama = (lugar: number, nombre: string): InstruccionWasm =>
  conNumero(`call $${nombre}`, 0x10, lugar);
export const llamaPorTabla = (firma: number, escrita: string): InstruccionWasm => ({
  texto: `call_indirect ${escrita}`,
  bytes: [0x11, ...sinSigno(firma), 0],
});
/** Sale de tantos bloques como diga, contando desde 0 el de más adentro. */
export const sale = (cuantos: number, siempre: boolean): InstruccionWasm =>
  conNumero(`${siempre ? 'br' : 'br_if'} ${cuantos}`, siempre ? 0x0c : 0x0d, cuantos);

const ABRE = { block: 0x02, loop: 0x03, if: 0x04 } as const;
export const abre = (clase: keyof typeof ABRE, resultado: TipoWasm | null = null): InstruccionWasm => ({
  texto: resultado === null ? clase : `${clase} (result ${resultado})`,
  bytes: [ABRE[clase], resultado === null ? 0x40 : BYTE_DE_TIPO[resultado]],
});

const LEE = { i32: 0x28, i64: 0x29, f64: 0x2b } as const;
const GUARDA = { i32: 0x36, i64: 0x37, f64: 0x39 } as const;
/** La dirección se escribe como un número más la que haya en la pila, y se promete que es múltiplo de cuatro. */
export const leeMemoria = (tipo: TipoWasm, mas: number): InstruccionWasm => ({
  texto: `${tipo}.load offset=${mas}`,
  bytes: [LEE[tipo], 2, ...sinSigno(mas)],
});
export const guardaMemoria = (tipo: TipoWasm, mas: number): InstruccionWasm => ({
  texto: `${tipo}.store offset=${mas}`,
  bytes: [GUARDA[tipo], 2, ...sinSigno(mas)],
});
export const PAGINAS: InstruccionWasm = { texto: 'memory.size', bytes: [0x3f, 0] };
/** Copia de un sitio a otro tantos bytes como diga la cima de la pila. */
export const COPIA: InstruccionWasm = { texto: 'memory.copy', bytes: [0xfc, 0x0a, 0, 0] };
export const CRECE: InstruccionWasm = { texto: 'memory.grow', bytes: [0x40, 0] };

export const escribirFirma = ({ parametros, resultado }: FirmaWasm): string =>
  [
    ...(parametros.length === 0 ? [] : [`(param ${parametros.join(' ')})`]),
    ...(resultado === null ? [] : [`(result ${resultado})`]),
  ].join(' ');

// El módulo

export interface FuncionBinaria {
  readonly firma: FirmaWasm;
  readonly locales: readonly TipoWasm[];
  readonly instrucciones: readonly InstruccionWasm[];
}
export interface GlobalBinaria {
  readonly nombre: string;
  readonly tipo: TipoWasm;
  readonly inicial: InstruccionWasm;
  readonly exportada: boolean;
}
export interface PartesDeModulo {
  /** Lo que pone el anfitrión. Sus números van delante de los de las funciones. */
  readonly importadas: readonly { readonly nombre: string; readonly firma: FirmaWasm }[];
  readonly funciones: readonly FuncionBinaria[];
  readonly globales: readonly GlobalBinaria[];
  /** Las firmas que usan las llamadas por tabla, en el orden en que se les ha dado número. */
  readonly firmas: readonly FirmaWasm[];
  /** Los números de las funciones que se pueden llamar por tabla. */
  readonly tabla: readonly number[];
  readonly exportadas: readonly { readonly nombre: string; readonly funcion: number }[];
  /** Lo que hay al principio de la memoria. */
  readonly memoria: readonly number[];
}

const enBytes = (nombre: string): readonly number[] => Array.from(nombre, (letra) => letra.charCodeAt(0));
const vector = (elementos: readonly (readonly number[])[]): readonly number[] => [
  ...sinSigno(elementos.length),
  ...elementos.flat(),
];
const conLargo = (bytes: readonly number[]): readonly number[] => [...sinSigno(bytes.length), ...bytes];

/** Las secciones de un módulo, cada una con su número y su nombre, para enseñarlas. */
export interface SeccionWasm {
  readonly nombre: string;
  readonly bytes: readonly number[];
}

/** Escribe los bytes del módulo, sección a sección. */
export function escribirSecciones(partes: PartesDeModulo): readonly SeccionWasm[] {
  const { importadas, funciones, globales, firmas, tabla, exportadas, memoria } = partes;
  const todas: string[] = [];
  const escritas: (readonly number[])[] = [];
  const numeroDe = (firma: FirmaWasm): number => {
    const clave = escribirFirma(firma);
    const conocida = todas.indexOf(clave);
    if (conocida !== -1) return conocida;
    const { parametros, resultado } = firma;
    escritas.push([
      0x60,
      ...vector(parametros.map((tipo) => [BYTE_DE_TIPO[tipo]])),
      ...vector(resultado === null ? [] : [[BYTE_DE_TIPO[resultado]]]),
    ]);
    return todas.push(clave) - 1;
  };
  // Las de las llamadas por tabla van primero, para que su número sea el que ya llevan escrito.
  firmas.forEach(numeroDe);
  const deImportar = importadas.map(({ nombre, firma }) => [
    ...conLargo(enBytes('l')),
    ...conLargo(enBytes(nombre)),
    0x00,
    ...sinSigno(numeroDe(firma)),
  ]);
  const deFunciones = funciones.map(({ firma }) => [...sinSigno(numeroDe(firma))]);
  const deGlobales = globales.map(({ tipo, inicial }) => [
    BYTE_DE_TIPO[tipo],
    0x01,
    ...inicial.bytes,
    en(sencilla('end').bytes, 0),
  ]);
  const deExportar = [
    ...exportadas.map(({ nombre, funcion }) => [...conLargo(enBytes(nombre)), 0x00, ...sinSigno(funcion)]),
    [...conLargo(enBytes('memoria')), 0x02, 0x00],
    ...globales.flatMap(({ nombre, exportada }, lugar) =>
      exportada ? [[...conLargo(enBytes(nombre)), 0x03, ...sinSigno(lugar)]] : [],
    ),
  ];
  const deCodigo = funciones.map(({ locales, instrucciones }) =>
    conLargo([
      ...vector(locales.map((tipo) => [1, BYTE_DE_TIPO[tipo]])),
      ...instrucciones.flatMap(({ bytes }) => bytes),
    ]),
  );
  const desdeElCero = [...constanteI32(0).bytes, en(sencilla('end').bytes, 0)];
  const secciones: readonly (readonly [number, string, readonly number[]])[] = [
    [1, 'firmas', vector(escritas)],
    [2, 'lo que pone el anfitrión', vector(deImportar)],
    [3, 'qué firma tiene cada función', vector(deFunciones)],
    [4, 'tabla de funciones', vector([[0x70, 0x00, ...sinSigno(tabla.length)]])],
    [5, 'memoria', vector([[0x00, 1]])],
    [6, 'variables globales', vector(deGlobales)],
    [7, 'lo que ve el anfitrión', vector(deExportar)],
    [
      9,
      'qué hay en la tabla',
      vector([[0x00, ...desdeElCero, ...vector(tabla.map((f) => [...sinSigno(f)]))]]),
    ],
    [10, 'código', vector(deCodigo)],
    [11, 'lo que hay en la memoria al empezar', vector([[0x00, ...desdeElCero, ...conLargo(memoria)]])],
  ];
  return [
    { nombre: 'cabecera', bytes: [0x00, ...enBytes('asm'), 0x01, 0x00, 0x00, 0x00] },
    ...secciones.map(([numero, nombre, bytes]) => ({ nombre, bytes: [numero, ...conLargo(bytes)] })),
  ];
}
