import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { letrasDeKatex } from './formulas.ts';

const dibujar = (tex: string, enBloque = false): string =>
  katex.renderToString(tex, { displayMode: enBloque });

describe('letras de KaTeX que pide una página', () => {
  it('sin fórmulas, ninguna', () => {
    expect(letrasDeKatex('<p>La pila crece hacia abajo.</p><pre><code>int x;</code></pre>')).toEqual([]);
  });

  it('una fórmula sencilla pide la letra de texto y la cursiva de las variables', () => {
    expect(letrasDeKatex(`<p>${dibujar('E = k x^2')}</p>`)).toEqual(['Main-Regular', 'Math-Italic']);
  });

  it('solo números y signos no piden la cursiva', () => {
    expect(letrasDeKatex(dibujar('2^{10} = 1024'))).toEqual(['Main-Regular']);
  });

  it('negritas, conjuntos y operadores grandes piden cada uno su letra', () => {
    const html = dibujar(
      '\\sum_{i=0}^{n} \\mathbf{v}_i \\in \\mathbb{R}^n \\left( \\frac{a}{b} \\right)',
      true,
    );
    expect(letrasDeKatex(html)).toEqual([
      'Main-Regular',
      'Math-Italic',
      'Main-Bold',
      'AMS-Regular',
      'Size2-Regular',
    ]);
  });

  it('un sumatorio en línea y un paréntesis algo mayor piden la primera letra de tamaños', () => {
    expect(letrasDeKatex(dibujar('\\sum_i x_i'))).toContain('Size1-Regular');
    expect(letrasDeKatex(dibujar('\\big( a \\big)'))).toContain('Size1-Regular');
  });

  it('los paréntesis que abrazan una fracción o una matriz piden las más grandes', () => {
    expect(letrasDeKatex(dibujar('\\bigg( a \\bigg)'))).toContain('Size3-Regular');
    expect(letrasDeKatex(dibujar('\\Bigg( a \\Bigg)'))).toContain('Size4-Regular');
    const alta = dibujar('\\left\\{ \\begin{matrix} a \\\\ b \\\\ c \\\\ d \\\\ e \\end{matrix} \\right.');
    expect(letrasDeKatex(alta)).toContain('Size4-Regular');
  });

  it('cambiar el cuerpo de la letra no es lo mismo que agrandar un delimitador', () => {
    expect(letrasDeKatex(dibujar('{\\tiny a} {\\small b}'))).not.toContain('Size1-Regular');
  });

  it('las cursivas y negritas de símbolos piden las suyas', () => {
    expect(letrasDeKatex(dibujar('\\boldsymbol{x} + \\mathit{id}'))).toEqual([
      'Main-Regular',
      'Main-Italic',
      'Math-BoldItalic',
    ]);
  });

  it('el mismo nombre en un texto, fuera de una fórmula, no cuenta', () => {
    expect(letrasDeKatex('<p>La clase mathnormal y la palabra katex.</p>')).toEqual([]);
  });
});
