import { describe, expect, it } from 'vitest';
import { claseDe, codificar, destinoDe, fuentesDe, textoDe } from './instrucciones.ts';
import type { Instruccion, Operacion } from './instrucciones.ts';

const instruccion = (
  operacion: Operacion,
  campos: Partial<Omit<Instruccion, 'operacion'>> = {},
): Instruccion => ({ operacion, rd: 0, rs1: 0, rs2: 0, inmediato: 0, redondeo: 0, ...campos });

/** Palabras que da `llvm-mc -triple=riscv32 -mattr=+m,+f --show-encoding` (LLVM 21.1.8). */
const DE_LLVM: readonly (readonly [Instruccion, number, string])[] = [
  [instruccion('lui', { rd: 10, inmediato: 0x12345 }), 0x12345537, 'lui a0, 0x12345'],
  [instruccion('auipc', { rd: 11, inmediato: 0xfffff }), 0xfffff597, 'auipc a1, 0xfffff'],
  [instruccion('jal', { rd: 1, inmediato: 2048 }), 0x001000ef, 'jal ra, 2048'],
  [instruccion('jal', { rd: 0, inmediato: -4 }), 0xffdff06f, 'jal zero, -4'],
  [instruccion('jalr', { rd: 5, rs1: 11, inmediato: -4 }), 0xffc582e7, 'jalr t0, -4(a1)'],
  [instruccion('beq', { rs1: 10, rs2: 11, inmediato: -4096 }), 0x80b50063, 'beq a0, a1, -4096'],
  [instruccion('bne', { rs1: 12, rs2: 13, inmediato: 4094 }), 0x7ed61fe3, 'bne a2, a3, 4094'],
  [instruccion('blt', { rs1: 14, rs2: 15, inmediato: 16 }), 0x00f74863, 'blt a4, a5, 16'],
  [instruccion('bge', { rs1: 8, rs2: 9, inmediato: -16 }), 0xfe9458e3, 'bge s0, s1, -16'],
  [instruccion('bltu', { rs1: 5, rs2: 6, inmediato: 8 }), 0x0062e463, 'bltu t0, t1, 8'],
  [instruccion('bgeu', { rs1: 7, rs2: 28, inmediato: -8 }), 0xffc3fce3, 'bgeu t2, t3, -8'],
  [instruccion('lb', { rd: 10, rs1: 2, inmediato: -2048 }), 0x80010503, 'lb a0, -2048(sp)'],
  [instruccion('lh', { rd: 11, rs1: 8, inmediato: 2047 }), 0x7ff41583, 'lh a1, 2047(s0)'],
  [instruccion('lw', { rd: 12, rs1: 13 }), 0x0006a603, 'lw a2, 0(a3)'],
  [instruccion('lbu', { rd: 13, rs1: 14, inmediato: 1 }), 0x00174683, 'lbu a3, 1(a4)'],
  [instruccion('lhu', { rd: 14, rs1: 15, inmediato: 2 }), 0x0027d703, 'lhu a4, 2(a5)'],
  [instruccion('sb', { rs2: 10, rs1: 2, inmediato: -1 }), 0xfea10fa3, 'sb a0, -1(sp)'],
  [instruccion('sh', { rs2: 11, rs1: 9, inmediato: 6 }), 0x00b49323, 'sh a1, 6(s1)'],
  [instruccion('sw', { rs2: 12, rs1: 31, inmediato: -2048 }), 0x80cfa023, 'sw a2, -2048(t6)'],
  [instruccion('addi', { rd: 10, rs1: 11, inmediato: -2048 }), 0x80058513, 'addi a0, a1, -2048'],
  [instruccion('slti', { rd: 10, rs1: 11, inmediato: 2047 }), 0x7ff5a513, 'slti a0, a1, 2047'],
  [instruccion('sltiu', { rd: 10, rs1: 11, inmediato: -1 }), 0xfff5b513, 'sltiu a0, a1, -1'],
  [instruccion('xori', { rd: 10, rs1: 11, inmediato: 0x555 }), 0x5555c513, 'xori a0, a1, 1365'],
  [instruccion('ori', { rd: 10, rs1: 11, inmediato: -1366 }), 0xaaa5e513, 'ori a0, a1, -1366'],
  [instruccion('andi', { rd: 10, rs1: 11, inmediato: 255 }), 0x0ff5f513, 'andi a0, a1, 255'],
  [instruccion('slli', { rd: 10, rs1: 11, inmediato: 31 }), 0x01f59513, 'slli a0, a1, 31'],
  [instruccion('srli', { rd: 10, rs1: 11, inmediato: 1 }), 0x0015d513, 'srli a0, a1, 1'],
  [instruccion('srai', { rd: 10, rs1: 11, inmediato: 17 }), 0x4115d513, 'srai a0, a1, 17'],
  [instruccion('add', { rd: 18, rs1: 19, rs2: 20 }), 0x01498933, 'add s2, s3, s4'],
  [instruccion('sub', { rd: 21, rs1: 22, rs2: 23 }), 0x417b0ab3, 'sub s5, s6, s7'],
  [instruccion('sll', { rd: 24, rs1: 25, rs2: 26 }), 0x01ac9c33, 'sll s8, s9, s10'],
  [instruccion('slt', { rd: 27, rs1: 29, rs2: 30 }), 0x01eeadb3, 'slt s11, t4, t5'],
  [instruccion('sltu', { rd: 31, rs1: 3, rs2: 4 }), 0x0041bfb3, 'sltu t6, gp, tp'],
  [instruccion('xor', { rd: 16, rs1: 17, rs2: 1 }), 0x0018c833, 'xor a6, a7, ra'],
  [instruccion('srl', { rd: 10, rs1: 11, rs2: 12 }), 0x00c5d533, 'srl a0, a1, a2'],
  [instruccion('sra', { rd: 10, rs1: 11, rs2: 12 }), 0x40c5d533, 'sra a0, a1, a2'],
  [instruccion('or', { rd: 10, rs1: 11, rs2: 12 }), 0x00c5e533, 'or a0, a1, a2'],
  [instruccion('and', { rd: 10, rs1: 11, rs2: 12 }), 0x00c5f533, 'and a0, a1, a2'],
  [instruccion('mul', { rd: 10, rs1: 11, rs2: 12 }), 0x02c58533, 'mul a0, a1, a2'],
  [instruccion('mulh', { rd: 10, rs1: 11, rs2: 12 }), 0x02c59533, 'mulh a0, a1, a2'],
  [instruccion('mulhsu', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5a533, 'mulhsu a0, a1, a2'],
  [instruccion('mulhu', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5b533, 'mulhu a0, a1, a2'],
  [instruccion('div', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5c533, 'div a0, a1, a2'],
  [instruccion('divu', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5d533, 'divu a0, a1, a2'],
  [instruccion('rem', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5e533, 'rem a0, a1, a2'],
  [instruccion('remu', { rd: 10, rs1: 11, rs2: 12 }), 0x02c5f533, 'remu a0, a1, a2'],
  [instruccion('flw', { rd: 0, rs1: 10, inmediato: -4 }), 0xffc52007, 'flw ft0, -4(a0)'],
  [instruccion('fsw', { rs2: 27, rs1: 31, inmediato: 2044 }), 0x7fbfae27, 'fsw fs11, 2044(t6)'],
  [instruccion('fadd.s', { rd: 0, rs1: 1, rs2: 2, redondeo: 7 }), 0x0020f053, 'fadd.s ft0, ft1, ft2'],
  [instruccion('fsub.s', { rd: 8, rs1: 9, rs2: 10, redondeo: 7 }), 0x08a4f453, 'fsub.s fs0, fs1, fa0'],
  [instruccion('fmul.s', { rd: 11, rs1: 12, rs2: 13, redondeo: 7 }), 0x10d675d3, 'fmul.s fa1, fa2, fa3'],
  [instruccion('fdiv.s', { rd: 14, rs1: 15, rs2: 16, redondeo: 7 }), 0x1907f753, 'fdiv.s fa4, fa5, fa6'],
  [instruccion('fsqrt.s', { rd: 17, rs1: 18, redondeo: 7 }), 0x580978d3, 'fsqrt.s fa7, fs2'],
  [instruccion('fsgnj.s', { rd: 19, rs1: 20, rs2: 21 }), 0x215a09d3, 'fsgnj.s fs3, fs4, fs5'],
  [instruccion('fsgnjn.s', { rd: 22, rs1: 23, rs2: 24 }), 0x218b9b53, 'fsgnjn.s fs6, fs7, fs8'],
  [instruccion('fsgnjx.s', { rd: 25, rs1: 26, rs2: 27 }), 0x21bd2cd3, 'fsgnjx.s fs9, fs10, fs11'],
  [instruccion('fmin.s', { rd: 28, rs1: 29, rs2: 30 }), 0x29ee8e53, 'fmin.s ft8, ft9, ft10'],
  [instruccion('fmax.s', { rd: 31, rs1: 3, rs2: 4 }), 0x28419fd3, 'fmax.s ft11, ft3, ft4'],
  [instruccion('fcvt.w.s', { rd: 10, rs1: 10, redondeo: 1 }), 0xc0051553, 'fcvt.w.s a0, fa0, rtz'],
  [instruccion('fcvt.wu.s', { rd: 10, rs1: 10, redondeo: 3 }), 0xc0153553, 'fcvt.wu.s a0, fa0, rup'],
  [instruccion('fcvt.w.s', { rd: 10, rs1: 10, redondeo: 0 }), 0xc0050553, 'fcvt.w.s a0, fa0, rne'],
  [instruccion('fcvt.w.s', { rd: 10, rs1: 10, redondeo: 2 }), 0xc0052553, 'fcvt.w.s a0, fa0, rdn'],
  [instruccion('fcvt.w.s', { rd: 10, rs1: 10, redondeo: 4 }), 0xc0054553, 'fcvt.w.s a0, fa0, rmm'],
  [instruccion('fcvt.w.s', { rd: 10, rs1: 10, redondeo: 7 }), 0xc0057553, 'fcvt.w.s a0, fa0'],
  [instruccion('fcvt.s.w', { rd: 10, rs1: 10, redondeo: 7 }), 0xd0057553, 'fcvt.s.w fa0, a0'],
  [instruccion('fcvt.s.wu', { rd: 10, rs1: 10, redondeo: 7 }), 0xd0157553, 'fcvt.s.wu fa0, a0'],
  [instruccion('fmv.x.w', { rd: 10, rs1: 10 }), 0xe0050553, 'fmv.x.w a0, fa0'],
  [instruccion('fmv.w.x', { rd: 10, rs1: 10 }), 0xf0050553, 'fmv.w.x fa0, a0'],
  [instruccion('feq.s', { rd: 10, rs1: 10, rs2: 11 }), 0xa0b52553, 'feq.s a0, fa0, fa1'],
  [instruccion('flt.s', { rd: 10, rs1: 10, rs2: 11 }), 0xa0b51553, 'flt.s a0, fa0, fa1'],
  [instruccion('fle.s', { rd: 10, rs1: 10, rs2: 11 }), 0xa0b50553, 'fle.s a0, fa0, fa1'],
  [instruccion('fclass.s', { rd: 10, rs1: 10 }), 0xe0051553, 'fclass.s a0, fa0'],
];

describe('la codificación de cada instrucción', () => {
  it.each(DE_LLVM)('%o se codifica como LLVM', (dada, palabra) => {
    expect(codificar(dada).toString(16)).toBe(palabra.toString(16));
  });

  it.each(DE_LLVM)('%o se escribe en el ensamblador de siempre', (dada, _palabra, texto) => {
    expect(textoDe(dada)).toBe(texto);
  });

  it('el redondeo de una suma solo se escribe cuando no es el dinámico', () => {
    expect(textoDe(instruccion('fadd.s', { rd: 10, rs1: 11, rs2: 12, redondeo: 0 }))).toBe(
      'fadd.s fa0, fa1, fa2, rne',
    );
  });
});

describe('lo que lee y lo que escribe cada instrucción', () => {
  it('una suma lee dos enteros y escribe otro', () => {
    const suma = instruccion('add', { rd: 10, rs1: 11, rs2: 12 });
    expect(fuentesDe(suma)).toEqual([
      { banco: 'x', numero: 11 },
      { banco: 'x', numero: 12 },
    ]);
    expect(destinoDe(suma)).toEqual({ banco: 'x', numero: 10 });
  });

  it('escribir en x0 no escribe nada, y leer x0 no depende de nadie', () => {
    const suma = instruccion('add', { rd: 0, rs1: 0, rs2: 12 });
    expect(destinoDe(suma)).toBeNull();
    expect(fuentesDe(suma)).toEqual([{ banco: 'x', numero: 12 }]);
  });

  it('f0 es un registro como los demás', () => {
    const suma = instruccion('fadd.s', { rd: 0, rs1: 0, rs2: 0, redondeo: 7 });
    expect(destinoDe(suma)).toEqual({ banco: 'f', numero: 0 });
    expect(fuentesDe(suma)).toEqual([
      { banco: 'f', numero: 0 },
      { banco: 'f', numero: 0 },
    ]);
  });

  it('un almacenamiento lee la base y el dato y no escribe registros', () => {
    const guardar = instruccion('fsw', { rs1: 2, rs2: 10, inmediato: 4 });
    expect(fuentesDe(guardar)).toEqual([
      { banco: 'x', numero: 2 },
      { banco: 'f', numero: 10 },
    ]);
    expect(destinoDe(guardar)).toBeNull();
  });

  it('las conversiones cruzan de banco', () => {
    const aEntero = instruccion('fcvt.w.s', { rd: 10, rs1: 11, redondeo: 1 });
    expect(fuentesDe(aEntero)).toEqual([{ banco: 'f', numero: 11 }]);
    expect(destinoDe(aEntero)).toEqual({ banco: 'x', numero: 10 });
    const aFlotante = instruccion('fmv.w.x', { rd: 3, rs1: 4 });
    expect(fuentesDe(aFlotante)).toEqual([{ banco: 'x', numero: 4 }]);
    expect(destinoDe(aFlotante)).toEqual({ banco: 'f', numero: 3 });
  });

  it('lui no lee registros y una bifurcación no escribe', () => {
    expect(fuentesDe(instruccion('lui', { rd: 5, inmediato: 1 }))).toEqual([]);
    expect(destinoDe(instruccion('beq', { rs1: 1, rs2: 2, inmediato: 8 }))).toBeNull();
  });
});

describe('la clase de cada instrucción', () => {
  it.each([
    ['add', 'entera'],
    ['lui', 'entera'],
    ['sltu', 'entera'],
    ['sll', 'desplazamiento'],
    ['srl', 'desplazamiento'],
    ['sra', 'desplazamiento'],
    ['slli', 'desplazamiento'],
    ['srli', 'desplazamiento'],
    ['srai', 'desplazamiento'],
    ['mul', 'multiplicacion'],
    ['mulhu', 'multiplicacion'],
    ['divu', 'division'],
    ['remu', 'division'],
    ['lw', 'carga'],
    ['flw', 'carga'],
    ['sb', 'almacenamiento'],
    ['fsw', 'almacenamiento'],
    ['bne', 'bifurcacion'],
    ['jal', 'salto'],
    ['jalr', 'salto'],
    ['fsub.s', 'flotante-suma'],
    ['fmul.s', 'flotante-producto'],
    ['fsqrt.s', 'flotante-division'],
    ['fcvt.s.w', 'flotante-sencilla'],
    ['fle.s', 'flotante-sencilla'],
  ] as const)('%s es %s', (operacion, clase) => {
    expect(claseDe(operacion)).toBe(clase);
  });
});
