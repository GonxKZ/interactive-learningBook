/** Cómo están las tres instrucciones, los registros y la memoria en cada paso de cada recorrido. */
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Registro, Situacion } from './que-hace.ts';

export interface Estado {
  /** Los bytes de cada una, en el orden de la memoria. */
  readonly bytes: Readonly<Record<Isa, readonly number[]>>;
  /** Las que hay en la mesa. Si solo hay una, está junto a los registros. */
  readonly filas: readonly Isa[];
  /** De cuál de ellas son los registros que se ven. */
  readonly corre: Isa;
  /** Cuántos bytes se deja atrás quien empieza a leer tarde. */
  readonly salta: number;
  readonly antes: Situacion;
  /** Hasta dónde se ha llegado: a leer los bits, a saber la dirección, a tener el dato o hasta el final. */
  readonly llega: 'bits' | 'direccion' | 'dato' | 'final';
  /** Las piezas de las que se está hablando. `null` si son todas. */
  readonly mirados: readonly string[] | null;
  /** Lo que se sabe cuando todavía no se ha leído entera: lo que dice y lo que se lleva sumado de la dirección. */
  readonly aMedias: { readonly dice: string; readonly suma?: readonly string[] } | null;
}

/** «48 03 04 cf», en el orden de la memoria. */
const enBytes = (texto: string): readonly number[] =>
  texto.split(' ').map((byte) => Number.parseInt(byte, 16));
/** «f8408409», que se escribe con el byte de menos peso al final y en la memoria va al revés. */
const palabra = (cifras: string): readonly number[] =>
  (cifras.match(/../gu) ?? []).toReversed().map((byte) => Number.parseInt(byte, 16));

const LISTA = [5n, 7n, 9n, 4n] as const;
const con = (
  registros: readonly (readonly [nombre: string, vale: bigint] | null)[],
  lista: readonly bigint[] = LISTA,
): Situacion => ({
  registros: registros.map((uno): Registro | null =>
    uno === null ? null : { nombre: uno[0], vale: uno[1] },
  ),
  lista,
});

/** Se han sumado ya los dos primeros números, 5 y 7, y toca el tercero. */
export const REPOSO: Estado = {
  bytes: { 'x86-64': enBytes('48 03 04 cf'), aarch64: palabra('f8408409'), riscv64: palabra('6114') },
  filas: ['x86-64', 'aarch64', 'riscv64'],
  corre: 'x86-64',
  salta: 0,
  antes: con([
    ['rdi', 1000n],
    ['rcx', 2n],
    ['rax', 12n],
  ]),
  llega: 'direccion',
  mirados: null,
  aMedias: null,
};
const DE_ARM = con([['x0', 1016n], null, ['x9', 0n]]);
const DE_RISCV = con([['a0', 1016n], null, ['a3', 0n]]);

type Cambios = Partial<Omit<Estado, 'bytes' | 'filas' | 'corre'>>;
const sola =
  (corre: Isa, leer: (texto: string) => readonly number[], antes: Situacion) =>
  (texto: string, cambios: Cambios = {}): Estado => ({
    ...REPOSO,
    antes,
    ...cambios,
    corre,
    filas: [corre],
    bytes: { ...REPOSO.bytes, [corre]: leer(texto) },
  });
const x86 = sola('x86-64', enBytes, REPOSO.antes);
const arm = sola('aarch64', palabra, DE_ARM);
const riscv = sola('riscv64', palabra, DE_RISCV);

/** En qué orden se lee la de x86-64, con el cuarto bit de cada registro al lado de los otros tres. */
const LECTURA: readonly (readonly [piezas: readonly string[], dice: string, suma?: readonly string[]])[] = [
  [['marca'], 'un prefijo'],
  [['w'], 'un prefijo, y de 64 bits'],
  [['codigo'], 'addq …'],
  [['r', 'reg'], 'addq …, %rax'],
  [['mod', 'rm'], 'addq (…), %rax'],
  [['b', 'base'], 'addq (%rdi…), %rax', ['1000']],
  [['x', 'indice'], 'addq (%rdi,%rcx…), %rax', ['1000', '+ 2']],
];
const POR_LEER = '48 03 04 cf';
const loLeido = (hasta: number): readonly string[] =>
  LECTURA.slice(0, hasta + 1).flatMap(([piezas]) => piezas);
const ENTERA = [...loLeido(LECTURA.length), 'escala'];

/** Un número que no cabe en cuatro bytes: 2³² + 9. Los cuatro primeros dicen 9, y el quinto, 1. */
const GRANDE = [5n, 7n, 4_294_967_305n, 4n] as const;
const conGrande = con(
  [
    ['rdi', 1000n],
    ['rcx', 2n],
    ['rax', 12n],
  ],
  GRANDE,
);
/** 03 02 01 en hexadecimal, con cada byte distinto: 3 + 2 · 256 + 1 · 65 536. */
const DISTINTOS = [5n, 7n, 66_051n, 4n] as const;
const enX0 = (vale: bigint, x9 = 0n, lista?: readonly bigint[]): Situacion =>
  con([['x0', vale], null, ['x9', x9]], lista);
const enA0 = (vale: bigint, a3 = 0n, lista?: readonly bigint[]): Situacion =>
  con([['a0', vale], null, ['a3', a3]], lista);
const vuelta = (i: bigint, suma: bigint): Situacion =>
  con([
    ['rdi', 1000n],
    ['rcx', i],
    ['rax', suma],
  ]);
const partiendoDe = (nombre: string): Situacion => con([[nombre, 1016n], null, ['rax', 12n]]);

/** Las tres en la mesa, y detrás, los registros de la que toca. */
const lasTres = (corre: Isa, mirados: readonly string[], aMedias: Estado['aMedias'] = null): Estado => ({
  ...REPOSO,
  corre,
  antes: { 'x86-64': REPOSO.antes, aarch64: DE_ARM, riscv64: DE_RISCV }[corre],
  mirados,
  aMedias,
});
const DE_AARCH64 = ['a-tamano', 'a-codigo', 'a-opc', 'a-inmediato', 'a-modo', 'a-rn', 'a-rd'] as const;
const mide = (cuanto: string): NonNullable<Estado['aMedias']> => ({ dice: `mide ${cuanto}` });

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  // Lo ya leído se queda encendido.
  leer: [
    ...LECTURA.map(([, dice, suma], paso) =>
      x86(POR_LEER, {
        llega: 'bits',
        mirados: loLeido(paso),
        aMedias: suma === undefined ? { dice } : { dice, suma },
      }),
    ),
    x86(POR_LEER, { mirados: ENTERA }),
    x86(POR_LEER, { llega: 'dato' }),
    x86(POR_LEER, { llega: 'final' }),
  ],
  'otra-operacion': ['48 03 04 cf', '48 2b 04 cf', '48 8b 04 cf', '48 8d 04 cf', '48 01 04 cf'].map((bytes) =>
    x86(bytes, { llega: 'final', mirados: ['codigo'] }),
  ),
  'el-bucle': [
    x86(POR_LEER, { antes: vuelta(0n, 0n), mirados: ['x', 'indice'] }),
    ...(
      [
        [0n, 0n],
        [1n, 5n],
        [2n, 12n],
        [3n, 21n],
      ] as const
    ).map(([i, suma]) => x86(POR_LEER, { antes: vuelta(i, suma), llega: 'final', mirados: ['x', 'indice'] })),
    // Lo que hay detrás de la lista no se sabe: se ve dónde lee y no lo que llega.
    x86(POR_LEER, { antes: vuelta(4n, 25n), mirados: ['x', 'indice'] }),
  ],
  'otra-escala': [
    x86('48 03 04 cf', { llega: 'final', mirados: ['escala'] }),
    x86('48 03 04 8f', { llega: 'final', mirados: ['escala'] }),
    x86('48 03 04 4f', { llega: 'dato', mirados: ['escala'] }),
    x86('48 03 04 4f', { llega: 'final', mirados: ['escala'] }),
  ],
  'con-desplazamiento': ['48 03 04 cf', '48 03 44 cf 08', '48 03 44 cf f8', '48 03 84 cf 08 00 00 00'].map(
    (bytes) => x86(bytes, { llega: 'final', mirados: ['mod'] }),
  ),
  'dos-registros': [
    x86('48 03 04 cf', { llega: 'final', mirados: ['mod', 'rm'] }),
    x86('48 03 c1', { llega: 'final', mirados: ['mod', 'b', 'rm'] }),
    x86('48 03 01', { llega: 'final', mirados: ['mod', 'b', 'rm'] }),
  ],
  quince: [
    x86('48 03 04 cf', { mirados: ['base'] }),
    x86('49 03 04 cf', {
      antes: con([
        ['r15', 1008n],
        ['rcx', 2n],
        ['rax', 12n],
      ]),
      llega: 'bits',
      mirados: ['b', 'base'],
    }),
    x86('49 03 04 cf', {
      antes: con([
        ['r15', 1008n],
        ['rcx', 2n],
        ['rax', 12n],
      ]),
      mirados: ['b', 'base'],
    }),
    x86('49 03 04 cf', {
      antes: con([
        ['r15', 1008n],
        ['rcx', 2n],
        ['rax', 12n],
      ]),
      llega: 'final',
      mirados: ['b', 'base'],
    }),
  ],
  'sin-w': [
    x86('48 03 04 cf', { antes: conGrande, llega: 'final', mirados: ['w'] }),
    x86('40 03 04 cf', { antes: conGrande, llega: 'dato', mirados: ['w'] }),
    x86('40 03 04 cf', { antes: conGrande, llega: 'final', mirados: ['w'] }),
  ],
  'un-byte-tarde': [
    x86(POR_LEER, { llega: 'final' }),
    x86(POR_LEER, { salta: 1, llega: 'final' }),
    x86(POR_LEER, { salta: 2, llega: 'final' }),
    x86(POR_LEER, { salta: 3, llega: 'bits' }),
  ],
  'mas-largas': (
    [
      ['48 03 07', 'rdi'],
      ['48 03 04 24', 'rsp'],
      ['48 03 45 00', 'rbp'],
    ] as const
  ).map(([bytes, puntero]) =>
    x86(bytes, {
      antes: partiendoDe(puntero),
      llega: 'final',
      mirados: ['mod', 'rm', 'escala', 'indice', 'base'],
    }),
  ),
  avanzar: [
    arm('f8408409', { antes: enX0(1000n) }),
    ...(
      [
        [1000n, 0n],
        [1008n, 5n],
        [1016n, 7n],
        [1024n, 9n],
      ] as const
    ).map(([puntero, habia]) => arm('f8408409', { antes: enX0(puntero, habia), llega: 'final' })),
  ],
  'antes-o-despues': ['f8408409', 'f8408c09', 'f8408009'].map((cifras) =>
    arm(cifras, { antes: enX0(1008n), llega: 'final', mirados: ['a-modo'] }),
  ),
  tamanos: ['f8408409', 'b8408409', '78408409', '38408409'].map((cifras) =>
    arm(cifras, { antes: enX0(1016n, 0n, DISTINTOS), llega: 'final', mirados: ['a-tamano'] }),
  ),
  'hacia-atras': ['f8408409', 'f85f8409', 'f84ff409', 'f8500409'].map((cifras) =>
    arm(cifras, { llega: 'final', mirados: ['a-inmediato'] }),
  ),
  escribir: [
    arm('f8408409', { llega: 'final', mirados: ['a-opc'] }),
    arm('f8008409', { antes: enX0(1016n, 30n), llega: 'dato', mirados: ['a-opc'] }),
    arm('f8008409', { antes: enX0(1016n, 30n), llega: 'final', mirados: ['a-opc'] }),
  ],
  'corta-y-larga': [
    riscv('6114', { llega: 'final' }),
    riscv('00053683', { llega: 'final' }),
    riscv('00053283', { antes: con([['a0', 1016n], null, ['t0', 0n]]), llega: 'final', mirados: ['r-rd'] }),
    riscv('0002b683', { antes: con([['t0', 1016n], null, ['a3', 0n]]), llega: 'final', mirados: ['r-rs1'] }),
  ],
  'inmediato-partido': [
    ...['6114', '6514', '6914'].map((cifras) =>
      riscv(cifras, { antes: enA0(1000n), llega: 'final', mirados: ['r-inmediato'] }),
    ),
    ...['6134', '7d74'].map((cifras) => riscv(cifras, { antes: enA0(1000n), mirados: ['r-inmediato'] })),
  ],
  'tres-bits': [
    riscv('6114', { antes: enA0(1016n, 30n, GRANDE), llega: 'final', mirados: ['r-funct3'] }),
    riscv('4114', { antes: enA0(1016n, 30n, GRANDE), llega: 'final', mirados: ['r-funct3'] }),
    riscv('e114', { antes: enA0(1016n, 30n, GRANDE), llega: 'dato', mirados: ['r-funct3'] }),
    riscv('e114', { antes: enA0(1016n, 30n, GRANDE), llega: 'final', mirados: ['r-funct3'] }),
  ],
  'mismo-papel': [
    lasTres('x86-64', ['b', 'base']),
    lasTres('aarch64', ['a-rn']),
    lasTres('riscv64', ['r-rs1']),
  ],
  'cuanto-mide': [
    lasTres('riscv64', ['r-opcode'], mide('2 bytes')),
    lasTres('aarch64', DE_AARCH64, mide('4 bytes')),
    lasTres('x86-64', ['marca', 'w', 'r', 'x', 'b'], mide('2 bytes o más')),
    lasTres('x86-64', ['codigo'], mide('3 bytes o más')),
    lasTres('x86-64', ['mod', 'rm', 'base'], mide('4 bytes')),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
