/**
 * Los programas de los casos, con los bytes que da Clang 21 y cada instrucción en su dirección. Todos empiezan en la 1000.
 *
 * Que los bytes dicen lo que pone al lado lo comprueba la prueba de la lámina con el decodificador del libro.
 */
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import type { Cuenta, NombreDeSalto } from './saltos.ts';

/** Un renglón del programa: una instrucción, o el nombre de un sitio, que no ocupa nada. */
export interface Renglon {
  readonly texto: string;
  readonly direccion: number;
  /** Vacío si es un nombre. */
  readonly bytes: readonly number[];
}
export interface Programa {
  readonly isa: Isa;
  readonly renglones: readonly Renglon[];
  /** Cómo se llaman los dos números que se comparan. El segundo puede ir escrito en la instrucción. */
  readonly numeros: readonly [string, string];
  readonly cuenta: Cuenta;
  /** La instrucción que compara, la que salta y los dos sitios por los que se puede seguir. */
  readonly compara: number;
  readonly salta: number;
  readonly siguiente: number;
  readonly destino: number;
  /** Los saltos que se dibujan: el suyo y, a veces, otro que mira las mismas banderas de otra manera. */
  readonly saltos: readonly NombreDeSalto[];
}
type Linea = string | readonly [bytes: string, texto: string];

const EMPIEZA = 1000;
/** «40 38 f7», en el orden de la memoria. */
const enBytes = (texto: string): readonly number[] =>
  texto.split(' ').map((byte) => Number.parseInt(byte, 16));

/** Un nombre, `destino:`, dice dónde empieza lo que viene detrás. El salto es la instrucción que acaba en ese nombre. */
function programa(
  { isa, numeros, saltos }: Pick<Programa, 'isa' | 'numeros' | 'saltos'>,
  ...lineas: readonly Linea[]
): Programa {
  const renglones: Renglon[] = [];
  let direccion = EMPIEZA;
  for (const linea of lineas) {
    const [suyos, texto] = typeof linea === 'string' ? [[], linea] : [enBytes(linea[0]), linea[1]];
    renglones.push({ texto, direccion, bytes: suyos });
    direccion += suyos.length;
  }
  const nombrado = (texto: string): Renglon | undefined =>
    renglones.find((uno) => uno.texto === `${texto.split(' ').at(-1) ?? ''}:`);
  const cual = renglones.findIndex(({ texto }) => nombrado(texto) !== undefined);
  const [salto, compara] = [
    renglones[cual],
    renglones.find(({ texto }) => /^(?:cmp|sub|test|blt)/u.test(texto)),
  ];
  if (salto === undefined || compara === undefined) throw new Error('Aquí no se compara o no se salta');
  return {
    isa,
    numeros,
    cuenta: compara.texto.startsWith('test') ? 'y' : 'resta',
    saltos,
    renglones,
    compara: compara.direccion,
    salta: salto.direccion,
    siguiente: salto.direccion + salto.bytes.length,
    destino: nombrado(salto.texto)?.direccion ?? 0,
  };
}

/* ---- x86-64 ---- */

const DEVUELVE = {
  0: ['b8 00 00 00 00', 'movl $0, %eax'],
  1: ['b8 01 00 00 00', 'movl $1, %eax'],
} as const;
const RET = ['c3', 'ret'] as const;
const COMPARA = ['40 38 f7', 'cmpb %sil, %dil'] as const;
const LOS_DOS = ['jg', 'ja'] as const;
/** El primer byte de cada salto corto. El segundo dice cuántos bytes hay hasta el destino. */
const CODIGO = { jg: '7f', jge: '7d', jl: '7c', js: '78', ja: '77' } as const;

/** Contesta 1 si se salta y 0 si no. */
const contesta = (
  nombre: string,
  salto: keyof typeof CODIGO,
  saltos: Programa['saltos'] = LOS_DOS,
  compara: Linea = COMPARA,
  segundo = 'sil',
): Programa =>
  programa(
    { isa: 'x86-64', numeros: ['dil', segundo], saltos },
    `${nombre}:`,
    compara,
    [`${CODIGO[salto]} 06`, `${salto} destino`],
    DEVUELVE[0],
    RET,
    'destino:',
    DEVUELVE[1],
    RET,
  );
/** Pone el 0 antes de saltar, y así solo hace falta un `ret` más. */
const conAlgoEnMedio = (en: Linea): Programa =>
  programa(
    { isa: 'x86-64', numeros: ['dil', 'sil'], saltos: LOS_DOS },
    'es_mayor:',
    COMPARA,
    en,
    ['7f 01', 'jg destino'],
    RET,
    'destino:',
    DEVUELVE[1],
    RET,
  );

/* ---- Las otras dos ---- */

const DE_ARM = ['b.gt', 'b.hi'] as const;
const enArm = (salto: Linea, ...antes: readonly Linea[]): readonly Linea[] => [
  ...antes,
  salto,
  ['00 00 80 52', 'mov w0, #0'],
  ['c0 03 5f d6', 'ret'],
  'destino:',
  ['20 00 80 52', 'mov w0, #1'],
  ['c0 03 5f d6', 'ret'],
];
const enRiscv = (salto: Linea): Programa =>
  programa(
    { isa: 'riscv64', numeros: ['a0', 'a1'], saltos: [] },
    'es_mayor:',
    salto,
    ['01 45', 'li a0, 0'],
    ['82 80', 'ret'],
    'destino:',
    ['05 45', 'li a0, 1'],
    ['82 80', 'ret'],
  );

export const PROGRAMAS = {
  'con-signo': contesta('es_mayor', 'jg'),
  'sin-signo': contesta('es_mayor', 'ja'),
  'o-igual': contesta('no_es_menor', 'jge', ['jge', 'jae']),
  'solo-el-signo': contesta('es_menor', 'js', ['js']),
  menor: contesta('es_menor', 'jl', ['jl']),
  'con-sub': contesta('es_mayor', 'jg', LOS_DOS, ['40 28 f7', 'subb %sil, %dil']),
  'con-cero': contesta('es_positivo', 'jg', ['jg'], ['40 84 ff', 'testb %dil, %dil'], 'dil'),
  indice: contesta('se_sale', 'ja', LOS_DOS, ['40 80 ff 04', 'cmpb $4, %dil'], '4'),
  letra: contesta('tras_la_z', 'jg', LOS_DOS, ['40 80 ff 7a', 'cmpb $122, %dil'], '122'),
  'con-mov': conAlgoEnMedio(DEVUELVE[0]),
  'con-xor': conAlgoEnMedio(['31 c0', 'xorl %eax, %eax']),
  'cuenta-atras': programa(
    { isa: 'x86-64', numeros: ['dil', '1'], saltos: ['jne'] },
    'vuelta:',
    ['40 80 ef 01', 'subb $1, %dil'],
    ['75 fa', 'jne vuelta'],
    RET,
  ),
  arm: programa(
    { isa: 'aarch64', numeros: ['w0', 'w1'], saltos: DE_ARM },
    'es_mayor:',
    ...enArm(['68 00 00 54', 'b.hi destino'], ['1f 00 01 6b', 'cmp w0, w1']),
  ),
  'letra-en-arm': programa(
    { isa: 'aarch64', numeros: ['w8', '122'], saltos: DE_ARM },
    'tras_la_z:',
    ...enArm(
      ['68 00 00 54', 'b.hi destino'],
      ['08 1c 00 12', 'and w8, w0, #0xff'],
      ['1f e9 01 71', 'cmp w8, #122'],
    ),
  ),
  riscv: enRiscv(['63 c4 a5 00', 'blt a1, a0, destino']),
  'riscv-sin-signo': enRiscv(['63 e4 a5 00', 'bltu a1, a0, destino']),
} as const satisfies Readonly<Record<string, Programa>>;
export type NombreDePrograma = keyof typeof PROGRAMAS;
