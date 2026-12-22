import { describe, expect, test } from 'vitest';
import { cambiarSimbolos, medirAOjo } from './simbolos.ts';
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

describe('lo que ocupa una fórmula, a ojo', () => {
  const ancho = (tex: string) => medirAOjo(tex).ancho;

  test('una fracción mide lo que su parte más larga, y un exponente, tres cuartos', () => {
    expect(ancho('a')).toBeCloseTo(0.6);
    expect(ancho('\\frac{abc}{d}')).toBeCloseTo(1.8 + 0.4);
    expect(ancho('a^b')).toBeCloseTo(0.6 + 0.45);
    expect(ancho('a_{bc}^d')).toBeCloseTo(0.6 + 0.9);
    expect(ancho('a + b')).toBeCloseTo(0.6 + 0.25 + 1.4 + 0.25 + 0.6);
  });

  test('una letra griega es una letra, y un texto o una función, tantas como tenga', () => {
    expect(ancho('\\alpha')).toBeCloseTo(0.6);
    expect(ancho('\\text{prep}')).toBeCloseTo(2.4);
    expect(ancho('\\log')).toBeCloseTo(1.8);
    expect(ancho('\\left(a\\right)')).toBeCloseTo(1.8);
  });

  test('la pieza más ancha es la que no se puede partir', () => {
    const pieza = (tex: string) => medirAOjo(tex).pieza;
    expect(pieza('a = bcdef')).toBeCloseTo(0.25 + 3);
    expect(pieza('a = -bcd')).toBeCloseTo(0.25 + 1.4 + 1.8);
    expect(pieza('a = \\left(b + c\\right)')).toBeCloseTo(ancho('\\left(b + c\\right)') + 0.25);
    expect(pieza('\\frac{a + b}{c}')).toBeCloseTo(ancho('\\frac{a + b}{c}'));
    expect(pieza('')).toBe(0);
  });

  test('dice dónde cae cada símbolo y por qué lado tiene sitio su nombre', () => {
    const { sitios } = medirAOjo('A = \\frac{b}{c + d}', marcasDe('A', 'b', 'c'));
    expect(sitios.get('A')).toEqual({ x: 0.3, abajo: true, arriba: true });
    expect(sitios.get('b')).toMatchObject({ abajo: false, arriba: true });
    expect(sitios.get('c')).toMatchObject({ abajo: true, arriba: false });
    const [b = 0, c = 0] = [sitios.get('b')?.x, sitios.get('c')?.x];
    expect(c).toBeLessThan(b);
  });

  test('si un símbolo sale varias veces, vale la que tiene sitio debajo', () => {
    const { sitios } = medirAOjo('\\frac{f}{n} + f', marcasDe('f'));
    expect(sitios.get('f')).toMatchObject({ abajo: true, arriba: true });
    expect(medirAOjo('f + \\frac{f}{n}', marcasDe('f')).sitios.get('f')?.x).toBeCloseTo(0.3);
  });

  test('encuentra los que están en un exponente y no los que no salen', () => {
    const { sitios } = medirAOjo('2^{n}', marcasDe('n', 'm'));
    expect(sitios.get('n')?.x).toBeCloseTo(0.6 + 0.225);
    expect(sitios.has('m')).toBe(false);
  });
});
