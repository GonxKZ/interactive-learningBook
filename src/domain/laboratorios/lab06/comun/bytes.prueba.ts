import { describe, expect, it } from 'vitest';

import {
  enteroConSignoDeOctetos,
  enteroDeOctetos,
  escribirDireccion,
  escribirNumero,
  escribirOctetos,
  octetosDeEntero,
  octetosDeReal,
  realDeOctetos,
} from './bytes.ts';

describe('los bytes de un valor en x86-64, el menos significativo primero', () => {
  it('escribe un entero de ocho bytes empezando por el de menos peso', () => {
    expect(octetosDeEntero(0x55555556b040, 8)).toEqual([0x40, 0xb0, 0x56, 0x55, 0x55, 0x55, 0, 0]);
    expect(octetosDeEntero(24, 4)).toEqual([24, 0, 0, 0]);
  });

  it('escribe un número negativo en complemento a dos', () => {
    expect(octetosDeEntero(-16, 8)).toEqual([0xf0, 255, 255, 255, 255, 255, 255, 255]);
  });

  it('escribe un double con el formato IEEE 754', () => {
    expect(octetosDeReal(1)).toEqual([0, 0, 0, 0, 0, 0, 0xf0, 0x3f]);
    expect(octetosDeReal(-2.5)).toEqual([0, 0, 0, 0, 0, 0, 0x04, 0xc0]);
  });

  it('lee lo mismo que se escribió', () => {
    expect(enteroDeOctetos(octetosDeEntero(0x7fff74001a10, 8))).toBe(0x7fff74001a10);
    expect(realDeOctetos(octetosDeReal(0.1))).toBe(0.1);
  });

  it('distingue un número negativo de uno enorme', () => {
    expect(enteroConSignoDeOctetos(octetosDeEntero(-16, 8))).toBe(-16);
    expect(enteroConSignoDeOctetos(octetosDeEntero(7, 4))).toBe(7);
  });

  it('lee como double unos bytes que eran un tamaño', () => {
    expect(realDeOctetos(octetosDeEntero(0x31, 8))).toBe(49 * Number.MIN_VALUE);
  });
});

describe('cómo se escriben los valores', () => {
  it('agrupa las direcciones de cuatro en cuatro cifras', () => {
    expect(escribirDireccion(0x55555556b040)).toBe('0x5555 5556 b040');
    expect(escribirDireccion(0x63c72ef80)).toBe('0x6 3c72 ef80');
    expect(escribirDireccion(0x31)).toBe('0x31');
    expect(escribirDireccion(0)).toBe('0x0');
  });

  it('separa los bytes y les da siempre dos cifras', () => {
    expect(escribirOctetos([0, 0xf0, 0x3f])).toBe('00 f0 3f');
  });

  it('escribe los números con coma decimal, signo menos y las cifras agrupadas como en el libro', () => {
    expect(escribirNumero(1)).toBe('1');
    expect(escribirNumero(3.141592653589793)).toBe('3,1416');
    expect(escribirNumero(-16)).toBe('−16');
    expect(escribirNumero(4000)).toBe('4000');
    expect(escribirNumero(24000)).toBe('24\u202F000');
    expect(escribirNumero(0)).toBe('0');
  });

  it('usa potencias de diez cuando el número es demasiado pequeño para verse', () => {
    expect(escribirNumero(49 * Number.MIN_VALUE)).toBe('2,4·10⁻³²²');
    expect(escribirNumero(-0.00001)).toBe('−1·10⁻⁵');
    expect(escribirNumero(0.0001)).toBe('0,0001');
  });

  it('y también cuando es tan grande que serían cifras y cifras', () => {
    expect(escribirNumero(1.5e300)).toBe('1,5·10³⁰⁰');
    expect(escribirNumero(1e21)).toBe('1·10²¹');
    expect(escribirNumero(1e15)).toBe('1\u202F000\u202F000\u202F000\u202F000\u202F000');
  });

  it('dice que se ha salido de lo que cabe en un double', () => {
    expect([Infinity, -Infinity, NaN].map(escribirNumero)).toEqual(['∞', '−∞', 'NaN']);
  });
});
