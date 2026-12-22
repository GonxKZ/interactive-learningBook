import { describe, expect, it } from 'vitest';
import { calculaLoMismo, leerInstruccion, loQueCalcula } from './programa.ts';
import type { Instruccion } from './programa.ts';

const leer = (texto: string): Instruccion => {
  const instruccion = leerInstruccion(texto);
  if (instruccion === null) throw new Error(`No se entiende «${texto}»`);
  return instruccion;
};
const programa = (...lineas: readonly string[]): readonly Instruccion[] => lineas.map(leer);

describe('leer una instrucción', () => {
  it('separa el destino y los dos operandos de una suma', () => {
    expect(leer('add t0, a0, a1')).toEqual({
      operacion: 'add',
      rd: 't0',
      rs1: 'a0',
      rs2: 'a1',
      inmediato: 0,
    });
  });

  it('en una carga, el operando es el registro de la dirección', () => {
    expect(leer('lw t0, 8(a0)')).toEqual({ operacion: 'lw', rd: 't0', rs1: 'a0', rs2: null, inmediato: 8 });
  });

  it('una escritura lee dos registros y no escribe ninguno', () => {
    expect(leer('sw t2, 8(a0)')).toEqual({ operacion: 'sw', rd: null, rs1: 'a0', rs2: 't2', inmediato: 8 });
  });

  it('lee el inmediato con su signo', () => {
    expect(leer('addi t0, t0, -1')).toEqual({
      operacion: 'addi',
      rd: 't0',
      rs1: 't0',
      rs2: null,
      inmediato: -1,
    });
  });

  it.each([
    '',
    'mul t0, a0, a1',
    'add t0, a0',
    'add t0, a0, z9',
    'lw t0, a0',
    'addi t0, a0, uno',
    'sw t0, 1(a0',
    'addi t0, a0, 2048',
    'addi t0, a0, -2049',
    'lw t0, 2048(a0)',
    'sw t0, -2049(a0)',
  ])('no se inventa nada con «%s»', (texto) => {
    expect(leerInstruccion(texto)).toBeNull();
  });
});

it('el inmediato llega hasta donde dan sus 12 bits', () => {
  expect(leer('addi t0, a0, 2047').inmediato).toBe(2047);
  expect(leer('lw t0, -2048(a0)').inmediato).toBe(-2048);
});

describe('lo que calcula un programa', () => {
  it('escribe el resultado como una cuenta con los datos del principio', () => {
    const calculo = loQueCalcula(
      programa('lw a0, 0(a0)', 'add a0, a0, a1', 'addi a1, a1, 9', 'xor a0, a0, a1'),
    );
    expect(calculo.registros.a0).toBe('([a0] + a1) ^ (a1 + 9)');
  });

  it('una lectura ve lo que se escribió antes en la misma dirección', () => {
    const calculo = loQueCalcula(programa('sw a1, 4(a0)', 'lw t0, 4(a0)', 'lw t1, 8(a0)'));
    expect(calculo.registros.t0).toBe('a1');
    expect(calculo.registros.t1).toBe('[a0 + 8]');
  });

  it('suma los desplazamientos de un puntero que avanza', () => {
    const calculo = loQueCalcula(programa('addi a0, a0, 4', 'lw t0, 4(a0)'));
    expect(calculo.registros.t0).toBe('[a0 + 8]');
  });

  it('un desplazamiento que vuelve al principio desaparece', () => {
    const calculo = loQueCalcula(programa('addi a0, a0, 4', 'lw t0, -4(a0)', 'addi t1, a1, -3'));
    expect(calculo.registros.t0).toBe('[a0]');
    expect(calculo.registros.t1).toBe('a1 - 3');
  });

  it('escribir en el registro cero no cambia nada', () => {
    const calculo = loQueCalcula(programa('add zero, a0, a1', 'add t0, zero, a1', 'addi t1, zero, 5'));
    expect(calculo.registros.t0).toBe('0 + a1');
    expect(calculo.registros.t1).toBe('5');
  });
});

describe('de dónde salen las direcciones', () => {
  it('un puntero que avanza sigue siendo el mismo', () => {
    expect(loQueCalcula(programa('sw a1, 0(a0)', 'addi a0, a0, 4', 'lw t0, 4(a0)')).bases).toEqual(['a0']);
  });

  it('dos registros distintos son dos', () => {
    expect(loQueCalcula(programa('sw a1, 0(a0)', 'lw t0, 0(a1)', 'add t1, a2, a3')).bases).toEqual([
      'a0',
      'a1',
    ]);
  });
});

describe('dos programas que calculan lo mismo', () => {
  const original = programa('lw a0, 0(a0)', 'add a0, a0, a1', 'addi a1, a1, 9', 'xor a0, a0, a1');

  it('no es lo mismo si se sube la suma del 9 tal como estaba', () => {
    const movido = programa('lw a0, 0(a0)', 'addi a1, a1, 9', 'add a0, a0, a1', 'xor a0, a0, a1');
    expect(calculaLoMismo(original, movido, ['a0'])).toBe(false);
  });

  it('es lo mismo si además se le cambia el registro', () => {
    const movido = programa('lw a0, 0(a0)', 'addi a2, a1, 9', 'add a0, a0, a1', 'xor a0, a0, a2');
    expect(calculaLoMismo(original, movido, ['a0'])).toBe(true);
  });

  it('una suma y una O exclusiva dan lo mismo con los operandos al revés, y una resta no', () => {
    const alReves = (operacion: string): boolean =>
      calculaLoMismo(
        programa('lw t0, 0(a0)', `${operacion} t1, t0, a1`),
        programa('lw t0, 0(a0)', `${operacion} t1, a1, t0`),
        ['t1'],
      );
    expect(['add', 'xor', 'sub'].map(alReves)).toEqual([true, true, false]);
  });

  it('se enseña como se escribió, aunque se compare de otra manera', () => {
    const calculo = loQueCalcula(programa('lw t0, 0(a0)', 'add t1, t0, a1', 'xor t2, a1, a0'));
    expect(calculo.registros.t1).toBe('[a0] + a1');
    expect(calculo.registros.t2).toBe('a1 ^ a0');
  });

  it('sumar cero a una cuenta la deja como estaba', () => {
    const uno = programa('add t0, a0, a1');
    expect(calculaLoMismo(uno, programa('add t0, a0, a1', 'addi t0, t0, 0'), ['t0'])).toBe(true);
  });

  it('una dirección hecha con una suma es la misma con los operandos al revés', () => {
    const uno = programa('add t0, a0, a1', 'sw a2, 4(t0)', 'lw t1, 4(t0)');
    const otro = programa('add t0, a1, a0', 'sw a2, 4(t0)', 'lw t1, 4(t0)');
    expect(calculaLoMismo(uno, otro, ['t0', 't1'])).toBe(true);
    expect(loQueCalcula(otro).memoria).toEqual({ '(a1 + a0) + 4': 'a2' });
  });

  it('un registro que nadie escribe vale lo del principio', () => {
    expect(calculaLoMismo(programa('addi a0, a0, 0'), programa('add t0, a0, a1'), ['a0'])).toBe(true);
    expect(calculaLoMismo(programa('addi a0, a0, 1'), programa('add t0, a0, a1'), ['a0'])).toBe(false);
  });

  it('mira también lo que queda en la memoria', () => {
    const uno = programa('sw a1, 0(a0)');
    expect(calculaLoMismo(uno, programa('sw a2, 0(a0)'), [])).toBe(false);
    expect(calculaLoMismo(uno, programa('sw a1, 4(a0)'), [])).toBe(false);
    expect(calculaLoMismo(uno, programa('sw a2, 0(a0)', 'sw a1, 0(a0)'), [])).toBe(true);
    expect(calculaLoMismo(uno, programa('sw a1, 0(a0)', 'sw a1, 4(a0)'), [])).toBe(false);
  });
});
