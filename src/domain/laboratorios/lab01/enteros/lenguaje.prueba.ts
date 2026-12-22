import { describe, expect, it } from 'vitest';
import {
  conversionHabitual,
  convertir,
  evaluarBinaria as evaluar,
  evaluarUnaria,
  promover,
  tipoC,
} from './lenguaje.ts';

const sc = tipoC(8, 'con-signo');
const uc = tipoC(8, 'sin-signo');
const ss = tipoC(16, 'con-signo');
const us = tipoC(16, 'sin-signo');
const i = tipoC(32, 'con-signo');
const u = tipoC(32, 'sin-signo');
const l = tipoC(64, 'con-signo');
const ul = tipoC(64, 'sin-signo');

const INT_MIN = -2_147_483_648n;
const INT_MAX = 2_147_483_647n;

describe('los tipos de C en x86-64 con Linux (LP64)', () => {
  it('cada anchura tiene su par de tipos', () => {
    expect([sc, uc, ss, us, i, u, l, ul].map(({ nombre }) => nombre)).toEqual([
      'signed char',
      'unsigned char',
      'short',
      'unsigned short',
      'int',
      'unsigned int',
      'long',
      'unsigned long',
    ]);
  });

  it('las promociones suben a `int` todo lo que es más estrecho', () => {
    expect([sc, uc, ss, us, i, u, l, ul].map((tipo) => promover(tipo).nombre)).toEqual([
      'int',
      'int',
      'int',
      'int',
      'int',
      'unsigned int',
      'long',
      'unsigned long',
    ]);
  });

  it('las conversiones habituales eligen un tipo común', () => {
    expect(conversionHabitual(i, i).nombre).toBe('int');
    expect(conversionHabitual(i, u).nombre).toBe('unsigned int');
    expect(conversionHabitual(u, i).nombre).toBe('unsigned int');
    expect(conversionHabitual(i, l).nombre).toBe('long');
    expect(conversionHabitual(u, l).nombre).toBe('long');
    expect(conversionHabitual(l, ul).nombre).toBe('unsigned long');
    expect(conversionHabitual(ul, i).nombre).toBe('unsigned long');
    expect(conversionHabitual(sc, uc).nombre).toBe('int');
  });
});

describe('convertir un valor a otro tipo', () => {
  it('si cabe, no cambia', () => {
    expect(convertir(127n, sc)).toEqual({ valor: 127n, veredicto: 'definida', regla: 'conversion-cabe' });
    expect(convertir(-5n, i)).toEqual({ valor: -5n, veredicto: 'definida', regla: 'conversion-cabe' });
  });

  it('a un tipo sin signo, da la vuelta', () => {
    expect(convertir(-1n, u)).toEqual({
      valor: 4_294_967_295n,
      veredicto: 'definida',
      regla: 'conversion-modular',
    });
    expect(convertir(256n, uc)).toEqual({ valor: 0n, veredicto: 'definida', regla: 'conversion-modular' });
  });

  it('a un tipo con signo donde no cabe, lo decide la implementación; GCC da la vuelta', () => {
    expect(convertir(200n, sc)).toEqual({
      valor: -56n,
      veredicto: 'implementacion',
      regla: 'conversion-implementacion',
    });
    expect(convertir(4_294_967_295n, i)).toEqual({
      valor: -1n,
      veredicto: 'implementacion',
      regla: 'conversion-implementacion',
    });
  });
});

describe('sumar, restar y multiplicar', () => {
  it('dos `signed char` se suman en `int`: 100 + 100 no desborda', () => {
    expect(evaluar('+', { tipo: sc, valor: 100n }, { tipo: sc, valor: 100n })).toEqual({
      tipo: i,
      valor: 200n,
      veredicto: 'definida',
      regla: 'cabe',
    });
  });

  it('con `int`, pasarse del máximo es comportamiento indefinido', () => {
    expect(evaluar('+', { tipo: i, valor: INT_MAX }, { tipo: i, valor: 1n })).toEqual({
      tipo: i,
      valor: null,
      veredicto: 'indefinida',
      regla: 'desbordamiento',
    });
    expect(evaluar('*', { tipo: i, valor: 65_536n }, { tipo: i, valor: 65_536n })).toMatchObject({
      valor: null,
      veredicto: 'indefinida',
    });
    expect(evaluar('-', { tipo: l, valor: -(1n << 63n) }, { tipo: l, valor: 1n })).toMatchObject({
      valor: null,
      veredicto: 'indefinida',
    });
  });

  it('sin signo, la cuenta da la vuelta y está definida', () => {
    expect(evaluar('+', { tipo: u, valor: 4_294_967_295n }, { tipo: u, valor: 1n })).toEqual({
      tipo: u,
      valor: 0n,
      veredicto: 'definida',
      regla: 'modular',
    });
    expect(evaluar('-', { tipo: u, valor: 3n }, { tipo: u, valor: 5n })).toMatchObject({
      valor: 4_294_967_294n,
      regla: 'modular',
    });
    expect(evaluar('*', { tipo: u, valor: 65_536n }, { tipo: u, valor: 65_536n })).toMatchObject({
      valor: 0n,
      regla: 'modular',
    });
  });

  it('sin signo, si el resultado cabe tampoco hay vuelta', () => {
    expect(evaluar('+', { tipo: u, valor: 1n }, { tipo: u, valor: 1n })).toMatchObject({
      valor: 2n,
      regla: 'cabe',
    });
  });

  it('dos `unsigned char` también se operan en `int`, con signo', () => {
    expect(evaluar('-', { tipo: uc, valor: 3n }, { tipo: uc, valor: 5n })).toMatchObject({
      tipo: i,
      valor: -2n,
      veredicto: 'definida',
    });
    expect(evaluar('*', { tipo: uc, valor: 240n }, { tipo: uc, valor: 2n })).toMatchObject({
      tipo: i,
      valor: 480n,
    });
  });

  it('mezclar `int` y `unsigned int` convierte el `int`', () => {
    expect(evaluar('+', { tipo: i, valor: -1n }, { tipo: u, valor: 1n })).toMatchObject({
      tipo: u,
      valor: 0n,
      regla: 'modular',
    });
  });
});

describe('dividir', () => {
  it('trunca hacia cero y el resto lleva el signo del dividendo', () => {
    expect(evaluar('/', { tipo: i, valor: -7n }, { tipo: i, valor: 2n })).toEqual({
      tipo: i,
      valor: -3n,
      veredicto: 'definida',
      regla: 'division',
    });
    expect(evaluar('%', { tipo: i, valor: -7n }, { tipo: i, valor: 2n })).toEqual({
      tipo: i,
      valor: -1n,
      veredicto: 'definida',
      regla: 'division',
    });
    expect(evaluar('%', { tipo: i, valor: 7n }, { tipo: i, valor: -2n })).toMatchObject({ valor: 1n });
  });

  it('entre cero es comportamiento indefinido, con signo o sin él', () => {
    for (const tipo of [sc, uc, i, u, ul]) {
      expect(evaluar('/', { tipo, valor: 7n }, { tipo, valor: 0n })).toMatchObject({
        valor: null,
        regla: 'division-entre-cero',
      });
      expect(evaluar('%', { tipo, valor: 7n }, { tipo, valor: 0n })).toMatchObject({
        valor: null,
        regla: 'division-entre-cero',
      });
    }
  });

  it('el mínimo entre −1 no cabe, y entonces ni `/` ni `%` están definidos', () => {
    expect(evaluar('/', { tipo: i, valor: INT_MIN }, { tipo: i, valor: -1n })).toMatchObject({
      valor: null,
      regla: 'cociente-no-cabe',
    });
    expect(evaluar('%', { tipo: i, valor: INT_MIN }, { tipo: i, valor: -1n })).toMatchObject({
      valor: null,
      regla: 'cociente-no-cabe',
    });
  });

  it('con `signed char`, −128 / −1 se hace en `int` y vale 128', () => {
    expect(evaluar('/', { tipo: sc, valor: -128n }, { tipo: sc, valor: -1n })).toMatchObject({
      tipo: i,
      valor: 128n,
      veredicto: 'definida',
    });
  });
});

describe('desplazar', () => {
  it('a la izquierda con signo: indefinido si no cabe o si el número es negativo', () => {
    expect(evaluar('<<', { tipo: i, valor: 1n }, { tipo: i, valor: 30n })).toMatchObject({
      valor: 1n << 30n,
      veredicto: 'definida',
    });
    expect(evaluar('<<', { tipo: i, valor: 1n }, { tipo: i, valor: 31n })).toMatchObject({
      valor: null,
      regla: 'izquierda-no-cabe',
    });
    expect(evaluar('<<', { tipo: i, valor: -1n }, { tipo: i, valor: 1n })).toMatchObject({
      valor: null,
      regla: 'izquierda-negativo',
    });
  });

  it('a la izquierda sin signo: da la vuelta', () => {
    expect(evaluar('<<', { tipo: u, valor: 1n }, { tipo: u, valor: 31n })).toMatchObject({
      valor: 2_147_483_648n,
      veredicto: 'definida',
    });
    expect(evaluar('<<', { tipo: u, valor: 3n }, { tipo: u, valor: 31n })).toMatchObject({
      valor: 2_147_483_648n,
      regla: 'modular',
    });
  });

  it('una cuenta negativa o igual a la anchura es comportamiento indefinido', () => {
    expect(evaluar('<<', { tipo: u, valor: 1n }, { tipo: u, valor: 32n })).toMatchObject({
      valor: null,
      regla: 'cuenta-fuera',
    });
    expect(evaluar('>>', { tipo: i, valor: 8n }, { tipo: i, valor: -1n })).toMatchObject({
      valor: null,
      regla: 'cuenta-fuera',
    });
    expect(evaluar('<<', { tipo: ul, valor: 1n }, { tipo: ul, valor: 64n })).toMatchObject({
      valor: null,
      regla: 'cuenta-fuera',
    });
    expect(evaluar('<<', { tipo: ul, valor: 1n }, { tipo: ul, valor: 63n })).toMatchObject({
      valor: 1n << 63n,
      veredicto: 'definida',
    });
  });

  it('un `unsigned char` se desplaza ya promovido a `int`', () => {
    expect(evaluar('<<', { tipo: uc, valor: 0x81n }, { tipo: uc, valor: 8n })).toMatchObject({
      tipo: i,
      valor: 0x8100n,
      veredicto: 'definida',
    });
    expect(evaluar('<<', { tipo: sc, valor: 1n }, { tipo: sc, valor: 31n })).toMatchObject({
      valor: null,
      regla: 'izquierda-no-cabe',
    });
  });

  it('el tipo del resultado es el del operando izquierdo promovido', () => {
    expect(evaluar('<<', { tipo: i, valor: 1n }, { tipo: ul, valor: 3n })).toMatchObject({
      tipo: i,
      valor: 8n,
    });
  });

  it('a la derecha, un negativo con signo lo decide la implementación; GCC copia el signo', () => {
    expect(evaluar('>>', { tipo: i, valor: -8n }, { tipo: i, valor: 1n })).toEqual({
      tipo: i,
      valor: -4n,
      veredicto: 'implementacion',
      regla: 'derecha-negativo',
    });
    expect(evaluar('>>', { tipo: i, valor: -7n }, { tipo: i, valor: 1n })).toMatchObject({ valor: -4n });
    expect(evaluar('>>', { tipo: i, valor: 8n }, { tipo: i, valor: 1n })).toEqual({
      tipo: i,
      valor: 4n,
      veredicto: 'definida',
      regla: 'derecha',
    });
    expect(evaluar('>>', { tipo: u, valor: 4_294_967_288n }, { tipo: u, valor: 1n })).toMatchObject({
      valor: 2_147_483_644n,
      veredicto: 'definida',
    });
  });
});

describe('las operaciones bit a bit', () => {
  it('se hacen sobre los operandos ya convertidos', () => {
    expect(evaluar('&', { tipo: i, valor: -1n }, { tipo: u, valor: 0xf0n })).toEqual({
      tipo: u,
      valor: 0xf0n,
      veredicto: 'definida',
      regla: 'bit-a-bit',
    });
    expect(evaluar('|', { tipo: sc, valor: -16n }, { tipo: sc, valor: 0x0fn })).toMatchObject({
      tipo: i,
      valor: -1n,
    });
    expect(evaluar('^', { tipo: l, valor: -1n }, { tipo: l, valor: 1n })).toMatchObject({
      tipo: l,
      valor: -2n,
    });
  });

  it('el complemento de un `unsigned char` sale negativo, porque se hace en `int`', () => {
    expect(evaluarUnaria('~', { tipo: uc, valor: 0n })).toEqual({
      tipo: i,
      valor: -1n,
      veredicto: 'definida',
      regla: 'bit-a-bit',
    });
    expect(evaluarUnaria('~', { tipo: u, valor: 0n })).toMatchObject({ tipo: u, valor: 4_294_967_295n });
  });
});

describe('cambiar de signo', () => {
  it('el mínimo de `int` no tiene opuesto: comportamiento indefinido', () => {
    expect(evaluarUnaria('-', { tipo: i, valor: INT_MIN })).toMatchObject({
      valor: null,
      regla: 'desbordamiento',
    });
  });

  it('un `signed char` se cambia de signo en `int`', () => {
    expect(evaluarUnaria('-', { tipo: sc, valor: -128n })).toMatchObject({
      tipo: i,
      valor: 128n,
      veredicto: 'definida',
    });
    expect(evaluarUnaria('-', { tipo: uc, valor: 1n })).toMatchObject({ tipo: i, valor: -1n });
  });

  it('sin signo da la vuelta', () => {
    expect(evaluarUnaria('-', { tipo: u, valor: 1n })).toMatchObject({
      tipo: u,
      valor: 4_294_967_295n,
      regla: 'modular',
    });
    expect(evaluarUnaria('-', { tipo: u, valor: 0n })).toMatchObject({ tipo: u, valor: 0n, regla: 'cabe' });
  });
});

describe('comparar', () => {
  it('−1 < 0u vale 0: el −1 se convierte antes en 4 294 967 295', () => {
    expect(evaluar('<', { tipo: i, valor: -1n }, { tipo: u, valor: 0n })).toEqual({
      tipo: i,
      valor: 0n,
      veredicto: 'definida',
      regla: 'comparacion',
    });
  });

  it('con dos `int`, −1 sí es menor que 0', () => {
    expect(evaluar('<', { tipo: i, valor: -1n }, { tipo: i, valor: 0n })).toMatchObject({
      tipo: i,
      valor: 1n,
    });
  });

  it('un `signed char` y un `unsigned char` se comparan en `int`', () => {
    expect(evaluar('<', { tipo: sc, valor: -1n }, { tipo: uc, valor: 0n })).toMatchObject({ valor: 1n });
  });
});
