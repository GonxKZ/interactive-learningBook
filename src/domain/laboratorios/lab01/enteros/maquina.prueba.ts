import { describe, expect, it } from 'vitest';
import { ejecutar, menorConSigno, menorSinSigno } from './maquina.ts';
import type { Banderas } from './maquina.ts';

const APAGADAS: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };
const ENCENDIDAS: Banderas = { cf: 1, of: 1, sf: 1, zf: 1 };
const banderas = (cf: Banderas['cf'], of: Banderas['of'], sf: Banderas['sf'], zf: Banderas['zf']) => ({
  cf,
  of,
  sf,
  zf,
});

describe('sumar y restar en x86-64', () => {
  it('127 + 1 en 8 bits cruza la costura con signo: OF, y no CF', () => {
    expect(ejecutar('add', 8, 0x7fn, 1n, APAGADAS)).toEqual({
      resultado: 0x80n,
      alto: null,
      banderas: banderas(0, 1, 1, 0),
      excepcion: false,
    });
  });

  it('255 + 1 en 8 bits cruza la costura sin signo: CF, y no OF', () => {
    expect(ejecutar('add', 8, 0xffn, 1n, ENCENDIDAS).banderas).toEqual(banderas(1, 0, 0, 1));
    expect(ejecutar('add', 8, 0xffn, 1n, ENCENDIDAS).resultado).toBe(0n);
  });

  it('−128 + −128 cruza las dos costuras', () => {
    expect(ejecutar('add', 8, 0x80n, 0x80n, APAGADAS).banderas).toEqual(banderas(1, 1, 0, 1));
  });

  it('en una resta CF dice si ha hecho falta pedir prestado', () => {
    expect(ejecutar('sub', 8, 5n, 3n, ENCENDIDAS)).toMatchObject({
      resultado: 2n,
      banderas: banderas(0, 0, 0, 0),
    });
    expect(ejecutar('sub', 8, 3n, 5n, APAGADAS)).toMatchObject({
      resultado: 0xfen,
      banderas: banderas(1, 0, 1, 0),
    });
    expect(ejecutar('sub', 8, 0x80n, 1n, APAGADAS)).toMatchObject({
      resultado: 0x7fn,
      banderas: banderas(0, 1, 0, 0),
    });
  });

  it('comparar resta sin guardar la diferencia', () => {
    expect(ejecutar('cmp', 32, 0xffff_ffffn, 0n, APAGADAS)).toEqual({
      resultado: null,
      alto: null,
      banderas: banderas(0, 0, 1, 0),
      excepcion: false,
    });
  });

  it('negar el mínimo lo deja igual y enciende OF', () => {
    expect(ejecutar('neg', 8, 0x80n, 0n, APAGADAS)).toMatchObject({
      resultado: 0x80n,
      banderas: banderas(1, 1, 1, 0),
    });
    expect(ejecutar('neg', 8, 0n, 0n, ENCENDIDAS)).toMatchObject({
      resultado: 0n,
      banderas: banderas(0, 0, 0, 1),
    });
    expect(ejecutar('neg', 8, 1n, 0n, APAGADAS)).toMatchObject({
      resultado: 0xffn,
      banderas: banderas(1, 0, 1, 0),
    });
    expect(ejecutar('neg', 32, 0x8000_0000n, 0n, APAGADAS)).toMatchObject({
      resultado: 0x8000_0000n,
      banderas: banderas(1, 1, 1, 0),
    });
  });
});

describe('las operaciones bit a bit', () => {
  it('NOT no toca las banderas', () => {
    expect(ejecutar('not', 8, 0x0fn, 0n, banderas(1, 0, 1, 0))).toMatchObject({
      resultado: 0xf0n,
      banderas: banderas(1, 0, 1, 0),
    });
  });

  it('AND, OR y XOR apagan CF y OF', () => {
    expect(ejecutar('and', 8, 0xf0n, 0x3cn, ENCENDIDAS)).toMatchObject({
      resultado: 0x30n,
      banderas: banderas(0, 0, 0, 0),
    });
    expect(ejecutar('or', 8, 0x80n, 0x01n, APAGADAS)).toMatchObject({
      resultado: 0x81n,
      banderas: banderas(0, 0, 1, 0),
    });
    expect(ejecutar('xor', 16, 0xaaaan, 0xaaaan, ENCENDIDAS)).toMatchObject({
      resultado: 0n,
      banderas: banderas(0, 0, 0, 1),
    });
  });
});

describe('multiplicar en dos mitades', () => {
  it('sin signo, 240 × 2 no cabe en 8 bits', () => {
    expect(ejecutar('mul', 8, 0xf0n, 2n, APAGADAS)).toEqual({
      resultado: 0xe0n,
      alto: 0x01n,
      banderas: banderas(1, 1, 'indefinida', 'indefinida'),
      excepcion: false,
    });
  });

  it('con signo, −16 × 2 cabe y deja los mismos ocho bits de abajo', () => {
    expect(ejecutar('imul', 8, 0xf0n, 2n, ENCENDIDAS)).toEqual({
      resultado: 0xe0n,
      alto: 0xffn,
      banderas: banderas(0, 0, 'indefinida', 'indefinida'),
      excepcion: false,
    });
  });

  it('con signo, 64 × 2 no cabe aunque la mitad alta sea cero', () => {
    expect(ejecutar('imul', 8, 0x40n, 2n, APAGADAS)).toMatchObject({
      resultado: 0x80n,
      alto: 0n,
      banderas: banderas(1, 1, 'indefinida', 'indefinida'),
    });
  });

  it('con 32 bits, 65 536 × 65 536 deja cero abajo y un uno arriba', () => {
    expect(ejecutar('mul', 32, 65_536n, 65_536n, APAGADAS)).toMatchObject({ resultado: 0n, alto: 1n });
    expect(ejecutar('imul', 32, 65_536n, 65_536n, APAGADAS)).toMatchObject({
      resultado: 0n,
      alto: 1n,
      banderas: banderas(1, 1, 'indefinida', 'indefinida'),
    });
  });
});

describe('dividir', () => {
  it('sin signo, 249 / 2', () => {
    expect(ejecutar('div', 8, 0xf9n, 2n, APAGADAS)).toEqual({
      resultado: 124n,
      alto: 1n,
      banderas: banderas('indefinida', 'indefinida', 'indefinida', 'indefinida'),
      excepcion: false,
    });
  });

  it('con signo, −7 / 2 trunca hacia cero y el resto lleva el signo del dividendo', () => {
    expect(ejecutar('idiv', 8, 0xf9n, 2n, APAGADAS)).toMatchObject({ resultado: 0xfdn, alto: 0xffn });
    expect(ejecutar('idiv', 32, 7n, 0xffff_fffen, APAGADAS)).toMatchObject({
      resultado: 0xffff_fffdn,
      alto: 1n,
    });
  });

  it('dividir entre cero o el mínimo entre −1 lanza #DE y no cambia nada', () => {
    const antes = banderas(1, 0, 1, 0);
    const error = { resultado: null, alto: null, banderas: antes, excepcion: true };
    expect(ejecutar('div', 8, 7n, 0n, antes)).toEqual(error);
    expect(ejecutar('idiv', 8, 7n, 0n, antes)).toEqual(error);
    expect(ejecutar('idiv', 8, 0x80n, 0xffn, antes)).toEqual(error);
    expect(ejecutar('idiv', 64, 1n << 63n, (1n << 64n) - 1n, antes)).toEqual(error);
    expect(ejecutar('div', 8, 0x80n, 0xffn, antes)).toMatchObject({
      resultado: 0n,
      alto: 0x80n,
      excepcion: false,
    });
  });
});

describe('desplazar y rotar, como lo hace un Zen 4', () => {
  it('desplazar una posición define OF', () => {
    expect(ejecutar('shl', 8, 0x81n, 1n, APAGADAS)).toMatchObject({
      resultado: 0x02n,
      banderas: banderas(1, 1, 0, 0),
    });
    expect(ejecutar('shr', 8, 0x81n, 1n, APAGADAS)).toMatchObject({
      resultado: 0x40n,
      banderas: banderas(1, 1, 0, 0),
    });
    expect(ejecutar('sar', 8, 0x81n, 1n, APAGADAS)).toMatchObject({
      resultado: 0xc0n,
      banderas: banderas(1, 0, 1, 0),
    });
  });

  it('más de una posición deja OF indefinida y CF con el último bit que sale', () => {
    expect(ejecutar('shl', 8, 0x81n, 7n, APAGADAS).banderas).toEqual(banderas(0, 'indefinida', 1, 0));
    expect(ejecutar('shr', 8, 0xc1n, 7n, APAGADAS).banderas).toEqual(banderas(1, 'indefinida', 0, 0));
    expect(ejecutar('shl', 64, 2n, 63n, APAGADAS).banderas).toEqual(banderas(1, 'indefinida', 0, 1));
  });

  it('SHL y SHR dejan CF sin definir si se sacan todos los bits, o más, y SAR no', () => {
    expect(ejecutar('shl', 8, 0x81n, 8n, APAGADAS)).toMatchObject({
      resultado: 0n,
      banderas: banderas('indefinida', 'indefinida', 0, 1),
    });
    expect(ejecutar('shl', 16, 0x81n, 17n, ENCENDIDAS)).toMatchObject({
      resultado: 0n,
      banderas: banderas('indefinida', 'indefinida', 0, 1),
    });
    expect(ejecutar('shr', 8, 0x81n, 8n, APAGADAS)).toMatchObject({
      resultado: 0n,
      banderas: banderas('indefinida', 'indefinida', 0, 1),
    });
    expect(ejecutar('sar', 8, 0x81n, 9n, APAGADAS)).toMatchObject({
      resultado: 0xffn,
      banderas: banderas(1, 'indefinida', 1, 0),
    });
    expect(ejecutar('sar', 8, 0x79n, 3n, ENCENDIDAS)).toMatchObject({
      resultado: 0x0fn,
      banderas: banderas(0, 'indefinida', 0, 0),
    });
  });

  it('la cuenta se queda con sus cinco bits de abajo, o seis con 64 bits', () => {
    const antes = banderas(1, 0, 1, 0);
    expect(ejecutar('shl', 8, 0x81n, 32n, antes)).toMatchObject({ resultado: 0x81n, banderas: antes });
    expect(ejecutar('shl', 8, 0x81n, 33n, APAGADAS)).toMatchObject({
      resultado: 0x02n,
      banderas: banderas(1, 1, 0, 0),
    });
    expect(ejecutar('shl', 32, 1n, 32n, antes)).toMatchObject({ resultado: 1n, banderas: antes });
    expect(ejecutar('shl', 64, 1n, 63n, APAGADAS)).toMatchObject({ resultado: 1n << 63n });
    expect(ejecutar('shl', 64, 1n, 64n, antes)).toMatchObject({ resultado: 1n, banderas: antes });
  });

  it('rotar solo toca CF y OF', () => {
    expect(ejecutar('rol', 8, 0x81n, 1n, ENCENDIDAS)).toMatchObject({
      resultado: 0x03n,
      banderas: banderas(1, 1, 1, 1),
    });
    expect(ejecutar('ror', 8, 0x81n, 1n, APAGADAS)).toMatchObject({
      resultado: 0xc0n,
      banderas: banderas(1, 0, 0, 0),
    });
    expect(ejecutar('ror', 8, 0x81n, 2n, APAGADAS)).toMatchObject({
      resultado: 0x60n,
      banderas: banderas(0, 'indefinida', 0, 0),
    });
  });

  it('rotar ocho posiciones un registro de 8 bits lo deja igual, pero toca CF', () => {
    expect(ejecutar('rol', 8, 0x81n, 8n, banderas(0, 0, 1, 1))).toMatchObject({
      resultado: 0x81n,
      banderas: banderas(1, 'indefinida', 1, 1),
    });
    expect(ejecutar('ror', 8, 0x80n, 16n, APAGADAS)).toMatchObject({
      resultado: 0x80n,
      banderas: banderas(1, 'indefinida', 0, 0),
    });
  });
  it('rotar cero posiciones no cambia el patrón ni las banderas', () => {
    const antes = banderas(1, 0, 1, 0);
    expect(ejecutar('rol', 8, 0x81n, 0n, antes)).toMatchObject({ resultado: 0x81n, banderas: antes });
    expect(ejecutar('ror', 8, 0x81n, 32n, antes)).toMatchObject({ resultado: 0x81n, banderas: antes });
  });
});

describe('ensanchar', () => {
  it('con signo copia el bit de signo y sin signo rellena con ceros', () => {
    const antes = banderas(0, 1, 0, 1);
    expect(ejecutar('movsx', 8, 0xfbn, 0n, antes, 32)).toEqual({
      resultado: 0xffff_fffbn,
      alto: null,
      banderas: antes,
      excepcion: false,
    });
    expect(ejecutar('movzx', 8, 0xfbn, 0n, antes, 32)).toEqual({
      resultado: 0xfbn,
      alto: null,
      banderas: antes,
      excepcion: false,
    });
    expect(ejecutar('movsx', 32, 0x8000_0000n, 0n, antes, 64)).toMatchObject({
      resultado: 0xffff_ffff_8000_0000n,
    });
  });
});

describe('las condiciones que leen las banderas', () => {
  it('menor con signo mira SF y OF; menor sin signo mira CF; si alguna es indefinida, devuelve indefinida', () => {
    const { banderas: trasComparar } = ejecutar('cmp', 32, 0xffff_ffffn, 0n, APAGADAS);
    expect(menorConSigno(trasComparar)).toBe(1);
    expect(menorSinSigno(trasComparar)).toBe(0);
    expect(menorConSigno(banderas(0, 1, 1, 0))).toBe(0);
    expect(menorSinSigno(banderas(1, 0, 0, 0))).toBe(1);
    expect(menorConSigno(banderas(0, 0, 'indefinida', 0))).toBe('indefinida');
    expect(menorConSigno(banderas(0, 'indefinida', 0, 0))).toBe('indefinida');
  });
});
