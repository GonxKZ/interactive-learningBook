import { describe, expect, it } from 'vitest';
import { PASOS } from '#contenido/laminas/lam-anatomia-de-una-instruccion/casos.ts';
import type { Estado } from '#contenido/laminas/lam-anatomia-de-una-instruccion/casos.ts';
import lamina from '#contenido/laminas/lam-anatomia-de-una-instruccion/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  REPOSO,
} from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import { leida, loQueHace } from '#contenido/laminas/lam-anatomia-de-una-instruccion/que-hace.ts';
import { RELATOS } from '#contenido/laminas/lam-anatomia-de-una-instruccion/relatos.ts';
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
import type { Isa } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
/** Lo que está impreso en un sólido, seguido y con los espacios corrientes. */
const pone = (estado: Estado, id: string): string =>
  (solido(estado, id)?.impresos ?? [])
    .map(({ texto }) => texto)
    .join(' ')
    .replaceAll('\u202F', ' ');
const enCada = (caso: keyof typeof PASOS, id: string): readonly string[] =>
  PASOS[caso].map((estado) => pone(estado, id));
const deBits = ({ id }: Solido): boolean => id.includes('-bit-');

const enBytes = (texto: string): readonly number[] =>
  texto.split(' ').map((byte) => Number.parseInt(byte, 16));
/** Los de una palabra, con el de menos peso delante, que es como están en la memoria. */
const palabra = (cifras: string): readonly number[] =>
  (cifras.match(/../gu) ?? []).toReversed().map((byte) => Number.parseInt(byte, 16));

describe('las tres instrucciones', () => {
  it('son las del capítulo', () => {
    const textos = REPOSO.filas.map((isa) => leida(isa, REPOSO.bytes[isa]).texto);
    expect(textos).toEqual(['addq (%rdi,%rcx,8), %rax', 'ldr x9, [x0], #8', 'ld a3, 0(a0)']);
  });

  it('hay algo en la mesa de cada pieza de la lámina, y nada que no sea de ninguna', () => {
    expect(new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });

  it.each([
    ['x86', '01001000000000110000010011001111'],
    ['aarch64', '11111000010000001000010000001001'],
    ['riscv', '0110000100010100'],
  ])('los bits de %s son un taco cada uno y se leen de izquierda a derecha', (pieza, bits) => {
    const tacos = montaje(REPOSO)
      .solidos.filter(({ id }) => id.startsWith(`${pieza}-bit-`))
      .toSorted((uno, otro) => uno.en[0] - otro.en[0]);
    expect(tacos.map(({ impresos }) => impresos?.[0]?.texto).join('')).toBe(bits);
    for (const { luz, impresos } of tacos) expect(luz).toBe(Number(impresos?.[0]?.texto));
  });

  it('cada campo dice el registro que nombra, con el cuarto bit de REX', () => {
    const nombres = [
      'x86-base-0',
      'x86-indice-0',
      'x86-reg-0',
      'aarch64-rn-0',
      'aarch64-rd-0',
      'riscv-rs1-0',
    ];
    expect(nombres.map((id) => pone(REPOSO, `${id}-letrero`))).toEqual([
      'rdi',
      'rcx',
      'rax',
      'x0',
      'x9',
      'a0',
    ]);
    expect(enCada('quince', 'x86-base-0-letrero')).toEqual(['rdi', 'r15', 'r15', 'r15']);
  });

  it('ningún sólido se repite en ningún paso', () => {
    for (const estado of [REPOSO, ...Object.values(PASOS).flat()]) {
      const ids = montaje(estado).solidos.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('lo que se ve en cada paso', () => {
  it('hay un estado por cada uno, y no se inventa ninguno', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos)
      expect(pasos.map((_, paso) => estadoDelPaso(id, paso))).toHaveLength(pasos.length);
    expect(() => estadoDelPaso('leer', 10)).toThrow('El montaje no conoce el paso 11');
    expect(() => estadoDelPaso('otro', 0)).toThrow('El montaje no conoce el recorrido «otro»');
  });

  it('la pieza de la que se habla está en la mesa, y sus bits, encendidos', () => {
    for (const { id, pasos } of lamina.recorridos) {
      for (const [paso, { pieza }] of pasos.entries()) {
        const suyos = montaje(estadoDelPaso(id, paso)).solidos.filter((uno) => uno.pieza === pieza);
        expect(suyos, `${id} ${paso + 1}`).not.toHaveLength(0);
        for (const uno of suyos.filter(deBits)) expect(uno.tono, `${id} ${paso + 1}`).toBeGreaterThan(0);
      }
    }
  });

  it('un campo del que se habla sube entero, con su nombre y sus bits', () => {
    const [antes, ahora] = [estadoDelPaso('leer', 2), estadoDelPaso('leer', 3)];
    const altura = (estado: Estado, id: string): number => solido(estado, id)?.en[1] ?? 0;
    const suben = montaje(ahora).solidos.filter(({ id }) => altura(ahora, id) > altura(antes, id));
    const deReg = suben.flatMap(({ id, pieza }) => (pieza === 'reg' ? [id] : []));
    expect(deReg).toEqual(['x86-reg-0', 'x86-reg-0-letrero', 'x86-bit-21', 'x86-bit-20', 'x86-bit-19']);
  });

  it('al leer, lo que se sabe de la instrucción va creciendo', () => {
    const encendidos = PASOS.leer.map((estado) => {
      const suyos = montaje(estado).solidos.filter((uno) => deBits(uno) && (uno.tono ?? 0) > 0);
      return suyos.length;
    });
    expect(encendidos.slice(0, 8)).toEqual([4, 5, 13, 17, 22, 26, 30, 32]);
    expect(enCada('leer', 'direccion').slice(4, 8)).toEqual(['', '1000', '1000 + 2', '1000 + 2 × 8 = 1016']);
  });

  it('el número que se trae es siempre el mismo taco, y se le ve ir de la memoria al registro', () => {
    expect([8, 9].map((paso) => solido(estadoDelPaso('leer', paso), 'dato')?.pieza)).toEqual([
      'memoria',
      'registros',
    ]);
    expect(enCada('leer', 'dato').slice(8)).toEqual(['9', '21']);
  });

  it.each([
    ['otra-operacion', ['21', '3', '9', '1016', 'v[2]: 21']],
    ['el-bucle', ['', '5', '12', '21', '25', '']],
    ['otra-escala', ['21', '19', '30 064 771 072', '30 064 771 084']],
    ['con-desplazamiento', ['21', '16', '19', '16']],
    ['dos-registros', ['21', '14', '']],
    ['quince', ['', '', '', '16']],
    ['sin-w', ['4 294 967 317', '9', '21']],
    ['un-byte-tarde', ['21', '21', '219', '']],
    ['mas-largas', ['21', '21', '21']],
    ['avanzar', ['', '5', '7', '9', '4']],
    ['antes-o-despues', ['7', '9', '9']],
    ['tamanos', ['66 051', '66 051', '515', '3']],
    ['escribir', ['9', '30', 'v[2]: 30']],
    ['corta-y-larga', ['9', '9', '9', '9']],
    ['inmediato-partido', ['5', '7', '9', '', '']],
    ['tres-bits', ['4 294 967 305', '9', '30', 'v[2]: 30']],
  ] as const)('en «%s» llega lo que dice el texto', (caso, llega) => {
    expect(enCada(caso, 'dato')).toEqual(llega);
  });

  it('el puntero de AArch64 avanza, retrocede o se queda', () => {
    expect(enCada('avanzar', 'puntero')).toEqual(['', '1008', '1016', '1024', '1032']);
    expect(enCada('antes-o-despues', 'puntero')).toEqual(['1016', '1016', '']);
    expect(enCada('hacia-atras', 'puntero')).toEqual(['1024', '1008', '1271', '760']);
  });

  it('en la vuelta de más la mesa sigue detrás de la lista, con ocho bytes de los que no se sabe nada', () => {
    const [ultima, deMas] = [4, 5].map((paso) => estadoDelPaso('el-bucle', paso));
    if (ultima === undefined || deMas === undefined) throw new Error('Faltan vueltas');
    expect(['registro-1', 'registro-2', 'direccion'].map((id) => pone(deMas, id))).toEqual([
      'rcx 4',
      'rax 25',
      '1000 + 4 × 8 = 1032',
    ]);
    const leidos = (estado: Estado): readonly Solido[] =>
      montaje(estado).solidos.filter(({ id, pieza }) => id.startsWith('byte-') && pieza === 'direccion');
    expect(leidos(ultima).map(({ impresos }) => impresos?.[0]?.texto)).toEqual([
      '04',
      ...Array.from({ length: 7 }, () => '00'),
    ]);
    expect(leidos(deMas).map(({ impresos }) => impresos?.[0]?.texto)).toEqual(
      Array.from({ length: 8 }, () => '?'),
    );
    // Están a continuación de los de la lista, encima de un cartón que en las otras vueltas no llega hasta ahí.
    const borde = (estado: Estado, id: string): number => {
      const suyo = solido(estado, id);
      return suyo !== undefined && 'mide' in suyo ? suyo.en[0] + suyo.mide[0] / 2 : Number.NaN;
    };
    const [primero] = leidos(deMas);
    expect(primero?.en[0]).toBeGreaterThan(borde(ultima, 'byte-31'));
    expect(borde(ultima, 'bandeja-memoria')).toBeLessThan(primero?.en[0] ?? 0);
    expect(borde(deMas, 'bandeja-memoria')).toBeGreaterThan(borde(deMas, 'byte-39'));
  });

  it('donde no hay memoria lo dice, y el último trozo de la corta suma 64 y 248', () => {
    expect(enCada('dos-registros', 'direccion').at(-1)).toBe('2: ahí no hay nada');
    expect(enCada('inmediato-partido', 'direccion').slice(3)).toEqual([
      '1000 + 64 = 1064',
      '1000 + 248 = 1248',
    ]);
  });
});

/* ---- Lo que cuentan los relatos ---- */

/** Las instrucciones que se nombran por sus bytes, y lo que lee en ellos el decodificador. */
const DICHAS: readonly (readonly [Isa, Readonly<Record<string, string>>])[] = [
  [
    'x86-64',
    {
      '48 03 04 cf': 'addq (%rdi,%rcx,8), %rax',
      '03 04 cf': 'addl (%rdi,%rcx,8), %eax',
      '66 48 03 04 cf': 'addq (%rdi,%rcx,8), %rax',
      'ff c0': 'incl %eax',
      '48 ff c0': 'incq %rax',
      '4c ff c0': 'incq %rax',
      '48 ff c8': 'decq %rax',
      '4c 8b 04 cf': 'movq (%rdi,%rcx,8), %r8',
      '4b 03 04 c8': 'addq (%r8,%r9,8), %rax',
      '49 03 07': 'addq (%r15), %rax',
      '49 03 04 24': 'addq (%r12), %rax',
      '49 03 45 00': 'addq (%r13), %rax',
      '48 03 c4': 'addq %rsp, %rax',
      '00 00': 'addb %al, (%rax)',
      '41 54': 'pushq %r12',
    },
  ],
  [
    'aarch64',
    {
      f8408409: 'ldr x9, [x0], #8',
      f8617809: 'ldr x9, [x0, x1, lsl #3]',
      f97ffc09: 'ldr x9, [x0, #32760]',
    },
  ],
  [
    'riscv64',
    {
      '6114': 'ld a3, 0(a0)',
      '00053683': 'ld a3, 0(a0)',
      '0521': 'addi a0, a0, 8',
      '9636': 'add a2, a2, a3',
      '6682': 'ld a3, 0(sp)',
      '6514': 'ld a3, 8(a0)',
      // Seis bytes atrás, que son los que ocupan las otras tres de la vuelta.
      feb51de3: 'bne a0, a1, 0xfffffffffffffffa',
    },
  ],
];
/** Las que el decodificador del libro no lee. Se han comprobado con LLVM 21, y la primera, además, en el procesador. */
const SOLO_EN_LLVM = new Set(['48 66 03 04 cf', 'fc408409']);

const { rdi, rcx } = { rdi: 1000n, rcx: 2n };
const LISTA = [5n, 7n, 9n, 4n] as const;
/** Cuánto queda en `rax` después de ejecutar una instrucción. */
const enRax = (
  bytes: string,
  rax: bigint,
  base = rdi,
  indice = rcx,
  lista: readonly bigint[] = LISTA,
): bigint | undefined =>
  loQueHace('x86-64', enBytes(bytes), {
    registros: [
      { nombre: 'rdi', vale: base },
      { nombre: 'rcx', vale: BigInt.asUintN(64, indice) },
      { nombre: 'rax', vale: rax },
    ],
    lista,
  }).despues.registros.find((uno) => uno?.nombre === 'rax')?.vale;
const mide = (bytes: string): number => leida('x86-64', enBytes(bytes)).largo;

describe('las cuentas de los relatos', () => {
  it('cada instrucción que se nombra por sus bytes es la que se dice', () => {
    for (const [isa, suyas] of DICHAS)
      for (const [cifras, texto] of Object.entries(suyas))
        expect(leida(isa, isa === 'x86-64' ? enBytes(cifras) : palabra(cifras)).texto, cifras).toBe(texto);
  });

  it('y no se nombra ninguna que no se haya comprobado', () => {
    const escritos = Object.values(RELATOS)
      .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos))
      .flatMap((parrafo) => Array.from(parrafo.matchAll(/`(?<cifras>[0-9a-f ]+)`/gu)))
      .map(({ groups }) => groups?.['cifras'] ?? '');
    const instrucciones = escritos.filter(
      (uno) => /^(?:[0-9a-f]{2} )+[0-9a-f]{2}$|^(?:[0-9a-f]{4}){1,2}$/u.test(uno) && /[2-9a-f]/u.test(uno),
    );
    const comprobadas = new Set([...DICHAS.flatMap(([, suyas]) => Object.keys(suyas)), ...SOLO_EN_LLVM]);
    // La de AArch64, tal como está en la memoria.
    comprobadas.add(
      palabra('f8408409')
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join(' '),
    );
    expect(instrucciones.filter((uno) => !comprobadas.has(uno))).toEqual([]);
    expect(new Set(instrucciones).size).toBeGreaterThan(20);
  });

  it('con REX pegado manda la W, y sin él la suma de 32 bits borra lo de arriba', () => {
    expect(enRax('66 48 03 04 cf', 65_530n)).toBe(65_539n);
    // Con el 66 en medio, el procesador del laboratorio deja un 3, que es lo que queda en 16 bits.
    expect(BigInt.asUintN(16, 65_530n + 9n)).toBe(3n);
    expect(enRax('03 04 cf', 2n ** 32n + 12n)).toBe(21n);
    expect(enRax('48 03 04 cf', 12n, rdi, rcx, [5n, 7n, 2n ** 32n + 9n, 4n])).toBe(2n ** 32n + 21n);
    expect(enRax('03 04 cf', 12n, rdi, rcx, [5n, 7n, 2n ** 32n + 9n, 4n])).toBe(21n);
  });

  it('en un solo byte, 506 más 9 son 259', () => {
    expect([256 + 250, 256 + ((250 + 9) % 256)]).toEqual([506, 259]);
    expect(enRax('02 04 cf', 506n)).toBe(259n);
  });

  it('poner a cero con 32 bits ocupa un byte menos, y sumar 1 ya no cabe en uno', () => {
    expect(['31 c0', '48 31 c0', 'ff c0', '48 ff c0', 'c3'].map(mide)).toEqual([2, 3, 2, 3, 1]);
  });

  it('los que acaban en 100 y en 101 llevan un byte más', () => {
    expect(['49 03 07', '49 03 04 24', '49 03 45 00'].map(mide)).toEqual([3, 4, 4]);
    expect(
      ['48 8b 44 24 08', '48 8b 47 08'].map((bytes) => [leida('x86-64', enBytes(bytes)).texto, mide(bytes)]),
    ).toEqual([
      ['movq 8(%rsp), %rax', 5],
      ['movq 8(%rdi), %rax', 4],
    ]);
  });

  it('de ocho en ocho desde el 03 están las ocho operaciones', () => {
    const operaciones = Array.from(
      { length: 8 },
      (_, i) => leida('x86-64', [0x48, 0x03 + 8 * i, 0x04, 0xcf]).texto,
    );
    expect(operaciones.map((texto) => texto.split(' ')[0])).toEqual([
      'addq',
      'orq',
      'adcq',
      'sbbq',
      'andq',
      'subq',
      'xorq',
      'cmpq',
    ]);
  });

  it('del 00 al 03 cambian el tamaño y el sentido', () => {
    const sumas = [0, 1, 2, 3].map((codigo) => leida('x86-64', [codigo, 0x04, 0xcf]).texto);
    expect(sumas).toEqual([
      'addb %al, (%rdi,%rcx,8)',
      'addl %eax, (%rdi,%rcx,8)',
      'addb (%rdi,%rcx,8), %al',
      'addl (%rdi,%rcx,8), %eax',
    ]);
  });

  it('las direcciones de los ejemplos', () => {
    expect(enRax('48 03 04 cf', 12n, 1008n, -1n)).toBe(12n + 5n);
    expect(enRax('48 03 04 0f', 12n, rdi, 16n)).toBe(21n);
    expect([1000 + 2 * 8, 1000 - 8, 2 + 1000 * 8, 1000 + 4 * 8]).toEqual([1016, 992, 8002, 1032]);
    // `leaq` con `rdi` de base y de índice multiplica por tres, y con la escala a 8, por nueve.
    expect(['48 8d 04 7f', '48 8d 04 ff'].map((bytes) => enRax(bytes, 0n, 7n))).toEqual([21n, 63n]);
    expect(mide('48 03 04 cd 00 00 00 00')).toBe(2 * mide('48 03 04 cf'));
    expect(7n * 2n ** 32n).toBe(30_064_771_072n);
  });

  it('los campos de AArch64 llenan los 32 bits, y su número con signo va de −256 a 255', () => {
    const { campos } = leida('aarch64', palabra('f8408409'));
    const cuantos = (...ids: readonly string[]): number =>
      campos.filter(({ id }) => ids.includes(id)).reduce((suma, { bits }) => suma + bits.length, 0);
    const repartidos = [
      cuantos('tamano'),
      cuantos('codigo', 'codigo-2'),
      cuantos('opc'),
      cuantos('inmediato'),
      cuantos('modo'),
      cuantos('rn'),
      cuantos('rd'),
    ];
    expect(repartidos).toEqual([2, 7, 2, 9, 2, 5, 5]);
    expect(repartidos.reduce((suma, uno) => suma + uno)).toBe(32);
    expect(Number.parseInt('111111000', 2) - 512).toBe(-8);
    expect(4095 * 8).toBe(32_760);
  });

  it('lo que se dice de otras cargas de AArch64', () => {
    const textos = ['38808409', 'f800841f', 'f84087ff', 'f81f0ffe', 'f84107fe', 'b8404409', '8b080128'];
    expect(textos.map((cifras) => leida('aarch64', palabra(cifras)).texto)).toEqual([
      'ldrsb x9, [x0], #8',
      'str xzr, [x0], #8',
      'ldr xzr, [sp], #8',
      'str x30, [sp, #-16]!',
      'ldr x30, [sp], #16',
      'ldr w9, [x0], #4',
      'add x8, x9, x8',
    ]);
  });

  it('las cuatro instrucciones de una vuelta son doce bytes, dieciséis o diez', () => {
    const largo = (isa: Isa, suyas: readonly (readonly number[])[]): number =>
      suyas.reduce((suma, bytes) => suma + leida(isa, bytes).largo, 0);
    // Cargar y sumar, avanzar y saltar, tal como las deja Clang 21 con `-O1`.
    expect(largo('x86-64', ['48 03 04 cf', '48 ff c1', '48 39 ce', '75 f4'].map(enBytes))).toBe(12);
    expect(largo('aarch64', ['f8408409', 'f1000421', '8b080128', '54ffffa1'].map(palabra))).toBe(16);
    const deRiscv = ['6114', '0521', '9636', 'feb51de3'].map(palabra);
    expect(largo('riscv64', deRiscv)).toBe(10);
    // Entre las cuatro salen los cuatro finales que puede haber.
    expect(deRiscv.map(([primero = 0]) => (primero % 4).toString(2).padStart(2, '0'))).toEqual([
      '00',
      '01',
      '10',
      '11',
    ]);
  });

  it('la corta de RISC-V reparte catorce bits, y con cinco llega a 248', () => {
    const { campos } = leida('riscv64', palabra('6114'));
    expect(campos.map(({ id, bits }) => [id, bits.length])).toEqual([
      ['funct3', 3],
      ['inmediato', 5],
      ['rs1', 3],
      ['rd', 3],
      ['opcode', 2],
    ]);
    expect(leida('riscv64', palabra('7d74')).texto).toBe('ld a3, 248(a0)');
    // Cargar y llevar solo se diferencian en el primer bit.
    expect(['6114', 'e114', '4114', 'c114'].map((cifras) => leida('riscv64', palabra(cifras)).texto)).toEqual(
      ['ld a3, 0(a0)', 'sd a3, 0(a0)', 'lw a3, 0(a0)', 'sw a3, 0(a0)'],
    );
    expect([0x6114 ^ 0xe114, 0x4114 ^ 0xc114]).toEqual([0x8000, 0x8000]);
    expect(decodificar('riscv64', [0, 0], 0n).tipo).toBe('desconocida');
  });
});
