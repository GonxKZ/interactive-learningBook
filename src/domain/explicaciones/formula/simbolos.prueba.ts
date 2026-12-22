import { describe, expect, test } from 'vitest';
import { cambiarSimbolos } from './simbolos.ts';
import type { Marca } from './simbolos.ts';

const marcasDe = (...tex: readonly string[]): readonly Marca[] => tex.map((uno) => ({ id: uno, tex: uno }));
const marcar = (tex: string, ...simbolos: readonly string[]) =>
  cambiarSimbolos(tex, marcasDe(...simbolos), (id) => `<${id}>`)
    .tex.replace(/\s+/gu, ' ')
    .trim();
/** Con cada símbolo cambiado por un número, como en la línea de debajo de la fórmula. */
const conNumeros = (tex: string, valores: Readonly<Record<string, string>>) =>
  cambiarSimbolos(tex, marcasDe(...Object.keys(valores)), (id) => valores[id] ?? '?', true)
    .tex.replace(/\s+/gu, ' ')
    .trim();

describe('dónde está cada símbolo', () => {
  test.each([
    ['A = E \\cdot P', ['A', 'E', 'P'], '<A> = <E> \\cdot <P>'],
    ['P = \\alpha \\cdot V^2 \\cdot f', ['\\alpha', 'V', 'f'], 'P = <\\alpha> \\cdot <V>^{2} \\cdot <f>'],
    ['f = \\frac{1}{T}', ['f', 'T'], '<f> = \\frac{1}{<T>}'],
    ['2^{12 + 9n}', ['n'], '2^{12 + 9<n>}'],
    ['e^{-t / (R \\cdot C)}', ['t', 'R', 'C'], 'e^{-<t> / (<R> \\cdot <C>)}'],
    [
      '\\left\\lfloor \\frac{v}{T} \\right\\rfloor',
      ['v', 'T'],
      '\\left\\lfloor \\frac{<v>}{<T>} \\right\\rfloor',
    ],
    ['\\sqrt[3]{x} + \\sqrt x', ['x'], '\\sqrt[3]{<x>} + \\sqrt{<x>}'],
  ])('%s', (tex, simbolos, marcada) => {
    expect(marcar(tex, ...simbolos)).toBe(marcada);
  });

  test('las letras de un texto no son símbolos', () => {
    expect(marcar('t_{\\text{reg}} + \\text{t} + \\max t', 't')).toBe(
      't_{\\text{reg}} + \\text{t} + \\max <t>',
    );
  });

  test('un índice hace otro símbolo, se escriba como se escriba', () => {
    expect(marcar('Q = Q_0 + Q_{0}^2', 'Q', 'Q_0')).toBe('<Q> = <Q_0> + <Q_0>^{2}');
    expect(marcar('t_{\\text{prep}} + t', 't_{ \\text{prep} }')).toBe('<t_{ \\text{prep} }> + t');
  });

  test('un símbolo puede tener dos piezas, y gana el más largo', () => {
    expect(marcar('\\Delta t + t', 't', '\\Delta t')).toBe('<\\Delta t> + <t>');
  });

  test('entre las piezas de un símbolo quedan los espacios que TeX necesita', () => {
    const dadas: string[] = [];
    cambiarSimbolos('\\Delta t^2', marcasDe('\\Delta t'), (_, tex) => {
      dadas.push(tex);
      return tex;
    });
    expect(dadas).toEqual(['\\Delta t']);
  });

  test('un símbolo con exponente propio no es el mismo sin él', () => {
    expect(marcar('\\sigma^2 + \\sigma', '\\sigma^2')).toBe('<\\sigma^2> + \\sigma');
  });

  test('dice los que no encuentra', () => {
    expect(cambiarSimbolos('a + b', marcasDe('a', 'c', 'b_1'), (id) => id).faltan).toEqual(['c', 'b_1']);
    expect(cambiarSimbolos('a', marcasDe('a'), (id) => id).faltan).toEqual([]);
  });

  test('lo que no es un símbolo se queda igual', () => {
    expect(marcar('\\log_2 N \\,\\text{ y }\\; 30\\,000')).toBe('\\log_{2} N \\,\\text{ y }\\; 30\\,000');
  });
});

describe('con números en lugar de letras', () => {
  test.each([
    ['2^{12 + 9n}', { n: '2' }, '2^{12 + 9\\cdot 2}'],
    ['B + 32\\,d + 4\\,n', { d: '3', n: '5' }, 'B + 32\\cdot 3 + 4\\cdot 5'],
    ['\\frac{t}{R C}', { t: '1', R: '2', C: '3' }, '\\frac{1}{2\\cdot 3}'],
    ['Q_0 \\, e^{-t}', { Q_0: '5', t: '1' }, '5\\cdot e^{-1}'],
    ['n(a + 1)n', { n: '2', a: '7' }, '2\\cdot (7 + 1)\\cdot 2'],
    ['\\left(a\\right)n', { a: '7', n: '2' }, '\\left(7\\right)\\cdot 2'],
    ['n\\log_2 n', { n: '8' }, '8\\cdot \\log_{2} 8'],
    ['2 + \\lceil n \\rceil n', { n: '8' }, '2 + \\lceil 8 \\rceil \\cdot 8'],
    ['a \\cdot b - c', { a: '1', b: '2', c: '3' }, '1 \\cdot 2 - 3'],
  ])('%s', (tex, valores, escrita) => {
    expect(conNumeros(tex, valores)).toBe(escrita);
  });
});
