import { describe, expect, it } from 'vitest';
import { escribir, leer, libresDe } from './programa.ts';
import type { Programa } from './programa.ts';

function leido(texto: string): Programa {
  const programa = leer(texto);
  if ('error' in programa) throw new Error(programa.error);
  return programa;
}
const queFalla = (texto: string): string => {
  const programa = leer(texto);
  return 'error' in programa ? programa.error : 'se entiende';
};
const vuelve = (texto: string): string => {
  const programa = leido(texto);
  return escribir(programa, programa.principal);
};

describe('se lee y se vuelve a escribir igual', () => {
  it.each([
    '1 + 2 * 3',
    '(1 + 2) * 3',
    '1 - (2 - 3)',
    '1 - 2 - 3',
    '-1 + 2',
    '1 < 2',
    'si 1 == 2 entonces 3 si no 4 + 5',
    '(si 1 < 2 entonces 3 si no 4) + 5',
  ])('%s', (texto) => {
    expect(vuelve(texto)).toBe(texto);
  });

  it('sobran los paréntesis y los espacios de más', () => {
    expect(vuelve('((1)+ (2*3))')).toBe('1 + 2 * 3');
  });
});

describe('las funciones', () => {
  it('se pueden usar antes de definirlas, y a sí mismas', () => {
    const programa = leido(
      'par(n) = si n == 0 entonces 1 si no impar(n - 1)\nimpar(n) = si n == 0 entonces 0 si no par(n - 1)\npar(4)',
    );
    expect(programa.funciones.map(({ nombre, parametros }) => [nombre, parametros])).toEqual([
      ['par', ['n']],
      ['impar', ['n']],
    ]);
  });

  it('un argumento puede ir con `!` delante, y se calcula antes de llamar', () => {
    expect(vuelve('f(x, y) = x\nf(1 + 2, !3 * 4)')).toBe('f(1 + 2, !(3 * 4))');
    expect(vuelve('f(x, y) = x\nf(1 + 2, !(3 * 4))')).toBe('f(1 + 2, !(3 * 4))');
  });

  it('se sabe qué variables usa cada trozo', () => {
    const programa = leido('f(x, y, z) = si x == 0 entonces y si no f(x - 1, y, 2)\nf(1, 2, 3)');
    const [f] = programa.funciones;
    expect(f === undefined ? [] : [...libresDe(programa, f.cuerpo)].toSorted()).toEqual(['x', 'y']);
  });
});

describe('lo que no se entiende', () => {
  it.each([
    ['', 'Escribe en la última línea la cuenta que hay que hacer.'],
    ['f(x) = x', 'Escribe en la última línea la cuenta que hay que hacer.'],
    ['f(x) = y\nf(1)', 'Línea 1. No se sabe qué es `y`.'],
    ['f(x) = x\ng(1)', 'Línea 2. No hay ninguna función que se llame `g`.'],
    ['f(x) = x\nf(1, 2)', 'Línea 2. A `f` hay que darle 1 argumento.'],
    ['f(x, y) = x\nf(1)', 'Línea 2. A `f` hay que darle 2 argumentos.'],
    ['f(x) = x\nf(x) = 1\nf(1)', 'Línea 2. Ya hay otra función que se llama `f`.'],
    ['f(x, x) = x\nf(1, 2)', 'Línea 1. Hay dos parámetros que se llaman `x`.'],
    ['1 + 2\n3', 'Línea 1. Aquí va una definición, como `doble(x) = x + x`. La cuenta va la última.'],
    ['si 1 < 2 entonces 3', 'Línea 1. A este `si` le falta el `si no`.'],
    ['si 1 < 2 3 si no 4', 'Línea 1. A este `si` le falta el `entonces`.'],
    ['1 +', 'Línea 1. Aquí falta algo.'],
    ['(1 + 2', 'Línea 1. Falta un paréntesis que cierre.'],
    ['1 + 2)', 'Línea 1. Aquí sobra `)`.'],
    ['1 + !2', 'Línea 1. El `!` solo va delante de un argumento.'],
    ['1 $ 2', 'Línea 1. Aquí sobra `$`.'],
  ])('%j', (texto, error) => {
    expect(queFalla(texto)).toBe(error);
  });
});
