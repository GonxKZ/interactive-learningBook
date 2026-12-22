import { describe, expect, it } from 'vitest';
import { DIRECCION_DEL_CODIGO, MAXIMO_DE_INSTRUCCIONES, ensamblar } from './ensamblador.ts';
import type { Ensamblado } from './ensamblador.ts';

const palabras = (ensamblado: Ensamblado): string[] =>
  ensamblado.correcto
    ? ensamblado.programa.instrucciones.map(({ palabra }) => palabra.toString(16).padStart(8, '0'))
    : ensamblado.errores.map(({ linea, mensaje }) => `${String(linea)}: ${mensaje}`);

const hex = (...lista: number[]): string[] => lista.map((palabra) => palabra.toString(16).padStart(8, '0'));

/** Cada línea y su palabra según `llvm-mc -triple=riscv32 -mattr=+m,+f --show-encoding` (LLVM 21.1.8). */
const DE_LLVM: readonly (readonly [string, number])[] = [
  ['lui a0, 0x12345', 0x12345537],
  ['auipc a1, 0xfffff', 0xfffff597],
  ['jal ra, 2048', 0x001000ef],
  ['jalr t0, -4(a1)', 0xffc582e7],
  ['jalr t0, a1, -4', 0xffc582e7],
  ['beq a0, a1, -4096', 0x80b50063],
  ['bne a2, a3, 4094', 0x7ed61fe3],
  ['bgeu t2, t3, -8', 0xffc3fce3],
  ['lb a0, -2048(sp)', 0x80010503],
  ['lh a1, 2047(s0)', 0x7ff41583],
  ['lw a2, 0(a3)', 0x0006a603],
  ['lw a2, (a3)', 0x0006a603],
  ['sw a2, -2048(t6)', 0x80cfa023],
  ['addi a0, a1, -2048', 0x80058513],
  ['xori a0, a1, 0x555', 0x5555c513],
  ['ori a0, a1, -1366', 0xaaa5e513],
  ['srai a0, a1, 17', 0x4115d513],
  ['sub s5, s6, s7', 0x417b0ab3],
  ['mulhsu a0, a1, a2', 0x02c5a533],
  ['remu a0, a1, a2', 0x02c5f533],
  ['flw ft0, -4(a0)', 0xffc52007],
  ['fsw fs11, 2044(t6)', 0x7fbfae27],
  ['fadd.s ft0, ft1, ft2', 0x0020f053],
  ['fadd.s fa0, fa1, fa2, rne', 0x00c58553],
  ['fsqrt.s fa7, fs2', 0x580978d3],
  ['fcvt.w.s a0, fa0, rtz', 0xc0051553],
  ['fcvt.wu.s a0, fa0, rup', 0xc0153553],
  ['fcvt.w.s a0, fa0', 0xc0057553],
  ['fcvt.s.wu fa0, a0', 0xd0157553],
  ['fmv.w.x fa0, a0', 0xf0050553],
  ['fclass.s a0, fa0', 0xe0051553],
  ['ADD A0, A1, A2', 0x00c58533],
  ['add x10, x11, x12', 0x00c58533],
  ['nop', 0x00000013],
  ['mv a0, a1', 0x00058513],
  ['not a0, a1', 0xfff5c513],
  ['neg a0, a1', 0x40b00533],
  ['seqz a0, a1', 0x0015b513],
  ['snez a0, a1', 0x00b03533],
  ['sltz a0, a1', 0x0005a533],
  ['sgtz a0, a1', 0x00b02533],
  ['beqz a0, 8', 0x00050463],
  ['bnez a0, 8', 0x00051463],
  ['blez a0, 8', 0x00a05463],
  ['bgez a0, 8', 0x00055463],
  ['bltz a0, 8', 0x00054463],
  ['bgtz a0, 8', 0x00a04463],
  ['bgt a0, a1, 8', 0x00a5c463],
  ['ble a0, a1, 8', 0x00a5d463],
  ['bgtu a0, a1, 8', 0x00a5e463],
  ['bleu a0, a1, 8', 0x00a5f463],
  ['j 8', 0x0080006f],
  ['jal 8', 0x008000ef],
  ['jr a0', 0x00050067],
  ['jalr a0', 0x000500e7],
  ['ret', 0x00008067],
  ['fmv.s fa0, fa1', 0x20b58553],
  ['fabs.s fa0, fa1', 0x20b5a553],
  ['fneg.s fa0, fa1', 0x20b59553],
];

function exigirCorrecto(fuente: string) {
  const ensamblado = ensamblar(fuente);
  if (!ensamblado.correcto) throw new Error(JSON.stringify(ensamblado.errores));
  return ensamblado;
}

describe('el ensamblador', () => {
  it.each(DE_LLVM)('«%s» da la palabra de LLVM', (linea, palabra) => {
    expect(palabras(ensamblar(linea))).toEqual(hex(palabra));
  });

  it('carga un inmediato con una sola instrucción cuando cabe', () => {
    expect(palabras(ensamblar('li a0, -2048'))).toEqual(hex(0x80000513));
    expect(palabras(ensamblar('li a3, 0x80000000'))).toEqual(hex(0x800006b7));
    expect(palabras(ensamblar('li a4, 0xfffff800'))).toEqual(hex(0x80000713));
  });

  it('carga un inmediato largo con lui y addi, como LLVM', () => {
    expect(palabras(ensamblar('li a0, 0x12345'))).toEqual(hex(0x00012537, 0x34550513));
    expect(palabras(ensamblar('li a2, 0x7fffffff'))).toEqual(hex(0x80000637, 0xfff60613));
    expect(palabras(ensamblar('li a2, -1'))).toEqual(hex(0xfff00613));
  });

  it('carga 2048 con lui y addi, aunque LLVM prefiera addi y slli', () => {
    expect(palabras(ensamblar('li a1, 2048'))).toEqual(hex(0x000015b7, 0x80058593));
  });

  it('coloca el código a partir de su dirección y resuelve las etiquetas', () => {
    const fuente = [
      '  li a0, 0',
      '  li a1, 10',
      'bucle: add a0, a0, a1',
      '  addi a1, a1, -1',
      '  bnez a1, bucle',
    ];
    const ensamblado = ensamblar(fuente.join('\n'));
    expect(
      ensamblado.correcto && ensamblado.programa.instrucciones.map(({ direccion }) => direccion),
    ).toEqual([0x1000, 0x1004, 0x1008, 0x100c, 0x1010]);
    expect(ensamblado.correcto && ensamblado.programa.etiquetas).toEqual([
      { nombre: 'bucle', direccion: 0x1008, linea: 3 },
    ]);
    expect(ensamblado.correcto && ensamblado.programa.instrucciones.map(({ texto }) => texto)).toEqual([
      'addi a0, zero, 0',
      'addi a1, zero, 10',
      'add a0, a0, a1',
      'addi a1, a1, -1',
      'bne a1, zero, -8',
    ]);
    expect(ensamblado.correcto && ensamblado.programa.instrucciones.map(({ linea }) => linea)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(DIRECCION_DEL_CODIGO).toBe(0x1000);
  });

  it('llama a una función con auipc y jalr, como LLVM', () => {
    const fuente = 'inicio: call f\nli a0, -2048\nli a1, 2048\nj fin\nf: ret\nfin: nop';
    expect(palabras(ensamblar(fuente))).toEqual(
      hex(0x00000097, 0x018080e7, 0x80000513, 0x000015b7, 0x80058593, 0x0080006f, 0x00008067, 0x00000013),
    );
  });

  it('una etiqueta puede ir sola en su línea y apuntar a la siguiente instrucción', () => {
    const ensamblado = ensamblar('fin:\n# nada\n\n  beq a0, a0, fin');
    expect(palabras(ensamblado)).toEqual(hex(0x00a50063));
  });

  it('dos etiquetas en la misma línea apuntan a la misma instrucción', () => {
    const ensamblado = ensamblar('a: b: nop');
    expect(ensamblado.correcto && ensamblado.programa.etiquetas.map(({ direccion }) => direccion)).toEqual([
      0x1000, 0x1000,
    ]);
  });

  it('ignora los comentarios y las líneas en blanco', () => {
    expect(palabras(ensamblar('# suma\n\n  add a0, a1, a2   # a0 = a1 + a2\n'))).toEqual(hex(0x00c58533));
  });

  it('un programa vacío no tiene instrucciones', () => {
    expect(palabras(ensamblar(''))).toEqual([]);
  });
});

describe('los errores del ensamblador', () => {
  const errores = (fuente: string): string[] => palabras(ensamblar(fuente));

  it('señala la instrucción que no existe', () => {
    expect(errores('nop\nfmadd.s fa0, fa1, fa2, fa3')).toEqual([
      '2: «fmadd.s» no es una instrucción del subconjunto de RISC-V de este laboratorio.',
    ]);
  });

  it('cuenta los operandos', () => {
    expect(errores('add a0, a1')).toEqual(['1: «add» lleva 3 operandos y aquí hay 2.']);
    expect(errores('ret a0')).toEqual(['1: «ret» lleva 0 operandos y aquí hay 1.']);
    expect(errores('li a0')).toEqual(['1: «li» lleva 2 operandos y aquí hay 1.']);
    expect(errores('jr')).toEqual(['1: «jr» lleva 1 operando y aquí hay 0.']);
  });

  it('no confunde los bancos de registros', () => {
    expect(errores('add a0, fa1, a2')).toEqual(['1: «fa1» no es un registro entero.']);
    expect(errores('fadd.s fa0, a1, fa2')).toEqual(['1: «a1» no es un registro de coma flotante.']);
  });

  it('comprueba el alcance de cada inmediato', () => {
    expect(errores('addi a0, a1, 2048')).toEqual(['1: 2048 no cabe en «addi», que admite de -2048 a 2047.']);
    expect(errores('slli a0, a1, 32')).toEqual(['1: 32 no cabe en «slli», que admite de 0 a 31.']);
    expect(errores('lui a0, -1')).toEqual(['1: -1 no cabe en «lui», que admite de 0 a 1048575.']);
    expect(errores('lw a0, 4096(sp)')).toEqual(['1: 4096 no cabe en «lw», que admite de -2048 a 2047.']);
    expect(errores('li a0, 0x100000000')).toEqual([
      '1: 4294967296 no cabe en «li», que admite de -2147483648 a 4294967295.',
    ]);
  });

  it('lee números decimales, hexadecimales y binarios, y rechaza lo demás', () => {
    expect(palabras(ensamblar('addi a0, a1, 0b101'))).toEqual(hex(0x00558513));
    expect(palabras(ensamblar('addi a0, a1, -0x10'))).toEqual(hex(0xff058513));
    expect(palabras(ensamblar('addi a0, a1, +7'))).toEqual(hex(0x00758513));
    expect(errores('addi a0, a1, 12x')).toEqual(['1: «12x» no es un número.']);
    expect(errores('addi a0, a1, 0x')).toEqual(['1: «0x» no es un número.']);
  });

  it('exige la forma de un acceso a memoria', () => {
    expect(errores('lw a0, sp')).toEqual(['1: «sp» no es un acceso a memoria: se escribe como «8(sp)».']);
    expect(errores('sw a0, 8(fa0)')).toEqual(['1: «fa0» no es un registro entero.']);
  });

  it('señala las etiquetas que faltan o que se repiten', () => {
    expect(errores('j lejos')).toEqual(['1: La etiqueta «lejos» no está definida.']);
    expect(errores('a: nop\na: nop')).toEqual(['2: La etiqueta «a» ya está definida en la línea 1.']);
  });

  it('exige saltos pares y al alcance de la instrucción', () => {
    expect(errores('beq a0, a1, 3')).toEqual([
      '1: La distancia de un salto tiene que ser par, y 3 no lo es.',
    ]);
    expect(errores('beq a0, a1, 4096')).toEqual([
      '1: El destino queda a 4096 bytes, fuera del alcance de «beq», de -4096 a 4094.',
    ]);
    expect(errores('jal ra, 1048576')).toEqual([
      '1: El destino queda a 1048576 bytes, fuera del alcance de «jal», de -1048576 a 1048574.',
    ]);
  });

  it('solo deja elegir el redondeo en las conversiones a entero', () => {
    expect(errores('fadd.s fa0, fa1, fa2, rtz')).toEqual([
      '1: «fadd.s» redondea aquí siempre al par más cercano: el modo «rtz» solo vale en fcvt.w.s y fcvt.wu.s.',
    ]);
    expect(errores('fcvt.w.s a0, fa0, rxx')).toEqual(['1: «rxx» no es un modo de redondeo.']);
    expect(palabras(ensamblar('fcvt.s.w fa0, a0, dyn'))).toEqual(hex(0xd0057553));
  });

  it('rechaza las directivas y las comas que sobran', () => {
    expect(errores('.data')).toEqual(['1: Las directivas como «.data» no forman parte de este laboratorio.']);
    expect(errores('add a0, a1, a2,')).toEqual(['1: Sobra una coma o falta un operando.']);
  });

  it('da un error por línea y sigue con las demás', () => {
    expect(errores('foo\nadd a0, a1, a2\nbar')).toEqual([
      '1: «foo» no es una instrucción del subconjunto de RISC-V de este laboratorio.',
      '3: «bar» no es una instrucción del subconjunto de RISC-V de este laboratorio.',
    ]);
  });

  it('no deja pasar un programa que no cabe en la memoria de instrucciones', () => {
    expect(errores('nop\n'.repeat(MAXIMO_DE_INSTRUCCIONES + 1))).toEqual([
      `${String(MAXIMO_DE_INSTRUCCIONES + 1)}: El programa no cabe: el código admite ${String(MAXIMO_DE_INSTRUCCIONES)} instrucciones como mucho.`,
    ]);
    expect(palabras(ensamblar('nop\n'.repeat(MAXIMO_DE_INSTRUCCIONES)))).toHaveLength(
      MAXIMO_DE_INSTRUCCIONES,
    );
  });

  it('recuerda cómo la escribió el lector, salvo si su línea da dos instrucciones', () => {
    const { programa } = exigirCorrecto('bucle:  LI   t0,10   # diez\nbnez t0 ,bucle\nli t1, 0x12345678');
    expect(programa.instrucciones.map(({ escrito }) => escrito)).toEqual([
      'li t0, 10',
      'bnez t0, bucle',
      'lui t1, 0x12345',
      'addi t1, t1, 1656',
    ]);
  });
});
