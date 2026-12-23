import { describe, expect, it } from 'vitest';
import type { Instruccion, Operacion } from './instrucciones.ts';
import { calcular, clasificar } from './semantica.ts';

const instruccion = (
  operacion: Operacion,
  campos: Partial<Omit<Instruccion, 'operacion'>> = {},
): Instruccion => ({ operacion, rd: 1, rs1: 2, rs2: 3, inmediato: 0, redondeo: 7, ...campos });

/** El valor que deja una instrucción que solo escribe un registro. */
const valor = (
  operacion: Operacion,
  a: number,
  b = 0,
  campos: Partial<Omit<Instruccion, 'operacion'>> = {},
): number => {
  const efecto = calcular(instruccion(operacion, campos), a, b, 0x1000);
  return efecto.tipo === 'valor' ? efecto.valor : Number.NaN;
};

const hex = (bits: number): string => (bits >>> 0).toString(16).padStart(8, '0');
const flotante = (operacion: Operacion, a: number, b = 0, redondeo = 7): string =>
  hex(valor(operacion, a | 0, b | 0, { redondeo }));

const MAX = 0x7fffffff;
const MIN = -0x80000000;
const NAN = 0x7fc00000;
const NAN_SENALIZADOR = 0x7f800001;
const INF = 0x7f800000;
const MENOS_INF = 0xff800000;
const CERO = 0;
const MENOS_CERO = 0x80000000;
const UNO = 0x3f800000;

describe('las operaciones enteras (riscv-2026-isa-spec, apartado 2.1.4)', () => {
  it('suma y resta dando la vuelta, sin desbordamiento', () => {
    expect(valor('add', MAX, 1)).toBe(MIN);
    expect(valor('sub', MIN, 1)).toBe(MAX);
    expect(valor('addi', 5, 0, { inmediato: -7 })).toBe(-2);
  });

  it('desplaza con los cinco bits de abajo del segundo operando', () => {
    expect(valor('sll', 1, 33)).toBe(2);
    expect(valor('srl', -8, 1)).toBe(0x7ffffffc);
    expect(valor('sra', -8, 1)).toBe(-4);
    expect(valor('slli', 1, 0, { inmediato: 31 })).toBe(MIN);
    expect(valor('srli', MIN, 0, { inmediato: 31 })).toBe(1);
    expect(valor('srai', MIN, 0, { inmediato: 31 })).toBe(-1);
  });

  it('compara con signo y sin signo', () => {
    expect(valor('slt', -1, 1)).toBe(1);
    expect(valor('slt', 1, -1)).toBe(0);
    expect(valor('sltu', -1, 1)).toBe(0);
    expect(valor('sltu', 1, -1)).toBe(1);
    expect(valor('slti', -1, 0, { inmediato: 0 })).toBe(1);
    expect(valor('sltiu', 0, 0, { inmediato: 1 })).toBe(1);
    expect(valor('sltiu', 5, 0, { inmediato: 1 })).toBe(0);
    expect(valor('sltiu', 5, 0, { inmediato: -1 })).toBe(1);
  });

  it('opera bit a bit', () => {
    expect(valor('xor', 0b1100, 0b1010)).toBe(0b0110);
    expect(valor('or', 0b1100, 0b1010)).toBe(0b1110);
    expect(valor('and', 0b1100, 0b1010)).toBe(0b1000);
    expect(valor('xori', 5, 0, { inmediato: -1 })).toBe(-6);
    expect(valor('ori', 0, 0, { inmediato: -1366 })).toBe(-1366);
    expect(valor('andi', -1, 0, { inmediato: 255 })).toBe(255);
  });

  it('lui pone los 20 bits de arriba y auipc los suma al contador de programa', () => {
    expect(valor('lui', 0, 0, { inmediato: 0x12345 })).toBe(0x12345000);
    expect(valor('lui', 0, 0, { inmediato: 0xfffff })).toBe(-4096);
    expect(valor('auipc', 0, 0, { inmediato: 1 })).toBe(0x2000);
  });
});

describe('la multiplicación y la división (apartado 4.5)', () => {
  it('mul da los 32 bits de abajo y mulh, mulhsu y mulhu los de arriba', () => {
    expect(valor('mul', 0x10000, 0x10000)).toBe(0);
    expect(valor('mul', -3, 7)).toBe(-21);
    expect(valor('mulh', 0x10000, 0x10000)).toBe(1);
    expect(valor('mulh', -1, -1)).toBe(0);
    expect(valor('mulh', MIN, MIN)).toBe(0x40000000);
    expect(valor('mulhu', -1, -1)).toBe(-2);
    expect(valor('mulhsu', -1, -1)).toBe(-1);
    expect(valor('mulhsu', 2, -1)).toBe(1);
  });

  it('divide redondeando hacia cero', () => {
    expect(valor('div', -7, 2)).toBe(-3);
    expect(valor('rem', -7, 2)).toBe(-1);
    expect(valor('div', 7, -2)).toBe(-3);
    expect(valor('rem', 7, -2)).toBe(1);
    expect(valor('divu', -1, 2)).toBe(MAX);
    expect(valor('remu', -1, 16)).toBe(15);
    expect(valor('divu', -2, -1)).toBe(0);
    expect(valor('remu', -2, -1)).toBe(-2);
  });

  it('entre cero da todo unos y deja el dividendo de resto (tabla 22)', () => {
    expect(valor('div', 5, 0)).toBe(-1);
    expect(valor('divu', 5, 0)).toBe(-1);
    expect(valor('rem', -5, 0)).toBe(-5);
    expect(valor('remu', -5, 0)).toBe(-5);
  });

  it('el único desbordamiento, -2^31 entre -1, deja el dividendo y resto cero', () => {
    expect(valor('div', MIN, -1)).toBe(MIN);
    expect(valor('rem', MIN, -1)).toBe(0);
  });
});

describe('los saltos y los accesos a memoria', () => {
  const efecto = (operacion: Operacion, a: number, b: number, inmediato: number) =>
    calcular(instruccion(operacion, { inmediato }), a, b, 0x1000);

  it('una bifurcación compara y dice adónde iría', () => {
    expect(efecto('beq', 3, 3, -8)).toEqual({ tipo: 'bifurcacion', tomada: true, destino: 0xff8 });
    expect(efecto('bne', 3, 3, 8)).toEqual({ tipo: 'bifurcacion', tomada: false, destino: 0x1008 });
    expect(efecto('blt', -1, 0, 8).tipo === 'bifurcacion' && efecto('blt', -1, 0, 8)).toMatchObject({
      tomada: true,
    });
    expect(efecto('bge', -1, 0, 8)).toMatchObject({ tomada: false });
    expect(efecto('bge', 0, 0, 8)).toMatchObject({ tomada: true });
    expect(efecto('bltu', -1, 0, 8)).toMatchObject({ tomada: false });
    expect(efecto('bltu', 0, -1, 8)).toMatchObject({ tomada: true });
    expect(efecto('bgeu', -1, 0, 8)).toMatchObject({ tomada: true });
    expect(efecto('bgeu', 0, -1, 8)).toMatchObject({ tomada: false });
  });

  it('jal y jalr guardan la vuelta, y jalr borra el bit de abajo del destino', () => {
    expect(efecto('jal', 0, 0, 16)).toEqual({ tipo: 'salto', destino: 0x1010, valor: 0x1004 });
    expect(efecto('jalr', 0x2003, 0, 0)).toEqual({ tipo: 'salto', destino: 0x2002, valor: 0x1004 });
    expect(efecto('jalr', 0x2000, 0, -4)).toEqual({ tipo: 'salto', destino: 0x1ffc, valor: 0x1004 });
  });

  it('las cargas y los almacenamientos calculan la dirección sin signo', () => {
    expect(efecto('lw', 0x2000, 0, 8)).toEqual({
      tipo: 'carga',
      direccion: 0x2008,
      ancho: 4,
      conSigno: true,
    });
    expect(efecto('lbu', 0x2000, 0, -1)).toEqual({
      tipo: 'carga',
      direccion: 0x1fff,
      ancho: 1,
      conSigno: false,
    });
    expect(efecto('lh', 0, 0, -2)).toEqual({
      tipo: 'carga',
      direccion: 0xfffffffe,
      ancho: 2,
      conSigno: true,
    });
    expect(efecto('lb', 0x2000, 0, 0)).toMatchObject({ ancho: 1, conSigno: true });
    expect(efecto('lhu', 0x2000, 0, 0)).toMatchObject({ ancho: 2, conSigno: false });
    expect(efecto('flw', 0x2000, 0, 4)).toEqual({
      tipo: 'carga',
      direccion: 0x2004,
      ancho: 4,
      conSigno: true,
    });
    expect(efecto('sw', 0x2000, 77, 4)).toEqual({
      tipo: 'almacenamiento',
      direccion: 0x2004,
      ancho: 4,
      valor: 77,
    });
    expect(efecto('sb', 0x2000, 77, 1)).toMatchObject({ ancho: 1 });
    expect(efecto('sh', 0x2000, 77, 2)).toMatchObject({ ancho: 2 });
    expect(efecto('fsw', 0x2000, UNO, 0)).toEqual({
      tipo: 'almacenamiento',
      direccion: 0x2000,
      ancho: 4,
      valor: UNO,
    });
  });
});

describe('la coma flotante sencilla (apartado 6.1)', () => {
  it('redondea cada operación una sola vez, al par más cercano', () => {
    expect(flotante('fadd.s', 0x3dcccccd, 0x3e4ccccd)).toBe('3e99999a');
    expect(flotante('fdiv.s', UNO, 0x40400000)).toBe('3eaaaaab');
    expect(flotante('fmul.s', 0x40400000, 0x3eaaaaab)).toBe('3f800000');
    expect(flotante('fsqrt.s', 0x40000000)).toBe('3fb504f3');
    expect(flotante('fsub.s', 0x40700000, 0x3fc00000)).toBe('40100000');
  });

  it('llega a los subnormales y redondea al par también allí', () => {
    expect(flotante('fmul.s', 0x006ce3ee, 0x3dcccccd)).toBe('000ae398');
    expect(flotante('fmul.s', 1, 0x3f000000)).toBe('00000000');
    expect(flotante('fmul.s', 1, 0x3fc00000)).toBe('00000002');
  });

  it('desborda a infinito y da el NaN canónico cuando no hay resultado', () => {
    expect(flotante('fmul.s', 0x7f61b1e6, 0x41200000)).toBe('7f800000');
    expect(flotante('fdiv.s', UNO, CERO)).toBe('7f800000');
    expect(flotante('fdiv.s', CERO, CERO)).toBe('7fc00000');
    expect(flotante('fsub.s', INF, INF)).toBe('7fc00000');
    expect(flotante('fadd.s', NAN_SENALIZADOR, UNO)).toBe('7fc00000');
    expect(flotante('fsqrt.s', 0xbf800000)).toBe('7fc00000');
  });

  it('copia signos sin mirar si es un NaN', () => {
    expect(flotante('fsgnj.s', UNO, MENOS_CERO)).toBe('bf800000');
    expect(flotante('fsgnjn.s', NAN_SENALIZADOR, CERO)).toBe('ff800001');
    expect(flotante('fsgnjx.s', 0xbf800000, MENOS_CERO)).toBe('3f800000');
  });

  it('el mínimo y el máximo ordenan -0 antes que +0 y se saltan un NaN', () => {
    expect(flotante('fmin.s', CERO, MENOS_CERO)).toBe('80000000');
    expect(flotante('fmin.s', MENOS_CERO, CERO)).toBe('80000000');
    expect(flotante('fmax.s', MENOS_CERO, CERO)).toBe('00000000');
    expect(flotante('fmax.s', CERO, MENOS_CERO)).toBe('00000000');
    expect(flotante('fmin.s', NAN, UNO)).toBe('3f800000');
    expect(flotante('fmax.s', UNO, NAN_SENALIZADOR)).toBe('3f800000');
    expect(flotante('fmin.s', NAN_SENALIZADOR, NAN_SENALIZADOR)).toBe('7fc00000');
    expect(flotante('fmin.s', UNO, 0x40000000)).toBe('3f800000');
    expect(flotante('fmax.s', UNO, 0x40000000)).toBe('40000000');
    expect(flotante('fmax.s', MENOS_INF, UNO)).toBe('3f800000');
  });

  it('compara sin ver iguales dos NaN', () => {
    expect(valor('feq.s', NAN, NAN)).toBe(0);
    expect(valor('feq.s', MENOS_CERO, CERO)).toBe(1);
    expect(valor('flt.s', MENOS_CERO, CERO)).toBe(0);
    expect(valor('fle.s', MENOS_CERO, CERO)).toBe(1);
    expect(valor('flt.s', UNO, 0x40000000)).toBe(1);
    expect(valor('fle.s', NAN, UNO)).toBe(0);
  });

  it('convierte a entero con cada modo de redondeo (tabla 26)', () => {
    const casos: readonly (readonly [number, number, number])[] = [
      [0x40200000, 0, 2],
      [0x40600000, 0, 4],
      [0xc0200000, 0, -2],
      [0x40200000, 7, 2],
      [0x40200000, 4, 3],
      [0xc0200000, 4, -3],
      [0x402ccccd, 1, 2],
      [0xc02ccccd, 1, -2],
      [0xc0066666, 2, -3],
      [0x40066666, 3, 3],
      [0x40066666, 0, 2],
      [0x402ccccd, 0, 3],
    ];
    for (const [bits, redondeo, entero] of casos) {
      expect(valor('fcvt.w.s', bits | 0, 0, { redondeo })).toBe(entero);
    }
  });

  it('satura al convertir fuera de rango, y un NaN cuenta como el mayor (tabla 29)', () => {
    expect(valor('fcvt.w.s', 0x4f32d05e, 0, { redondeo: 1 })).toBe(MAX);
    expect(valor('fcvt.w.s', 0xcf32d05e | 0, 0, { redondeo: 1 })).toBe(MIN);
    expect(valor('fcvt.w.s', NAN, 0, { redondeo: 1 })).toBe(MAX);
    expect(valor('fcvt.w.s', INF, 0, { redondeo: 1 })).toBe(MAX);
    expect(valor('fcvt.w.s', MENOS_INF | 0, 0, { redondeo: 1 })).toBe(MIN);
    expect(valor('fcvt.wu.s', 0xbf800000 | 0, 0, { redondeo: 1 })).toBe(0);
    expect(valor('fcvt.wu.s', 0xbecccccd | 0, 0, { redondeo: 1 })).toBe(0);
    expect(valor('fcvt.wu.s', 0xbecccccd | 0, 0, { redondeo: 2 })).toBe(0);
    expect(valor('fcvt.wu.s', NAN, 0, { redondeo: 1 })).toBe(-1);
    expect(valor('fcvt.wu.s', 0x4f9502f9, 0, { redondeo: 1 })).toBe(-1);
    expect(valor('fcvt.wu.s', 0x4f32d05e, 0, { redondeo: 1 })).toBe(3000000000 | 0);
  });

  it('convierte enteros a coma flotante redondeando al par', () => {
    expect(flotante('fcvt.s.w', -1)).toBe('bf800000');
    expect(flotante('fcvt.s.w', 16777217)).toBe('4b800000');
    expect(flotante('fcvt.s.w', 16777219)).toBe('4b800002');
    expect(flotante('fcvt.s.wu', -1)).toBe('4f800000');
    expect(flotante('fcvt.s.w', -1, 0, 0)).toBe('bf800000');
  });

  it('mueve los bits tal cual entre los dos bancos', () => {
    expect(valor('fmv.x.w', NAN_SENALIZADOR)).toBe(NAN_SENALIZADOR);
    expect(valor('fmv.w.x', -1)).toBe(-1);
  });

  it('clasifica cada clase de número con un bit (tabla 30)', () => {
    const casos: readonly (readonly [number, number])[] = [
      [MENOS_INF, 0],
      [0xbf800000, 1],
      [0x80000001, 2],
      [MENOS_CERO, 3],
      [CERO, 4],
      [1, 5],
      [UNO, 6],
      [INF, 7],
      [NAN_SENALIZADOR, 8],
      [NAN, 9],
      [0xffc00000, 9],
    ];
    for (const [bits, bit] of casos) {
      expect(valor('fclass.s', bits | 0)).toBe(1 << bit);
      expect(clasificar(bits | 0)).toBe(1 << bit);
    }
  });
});
