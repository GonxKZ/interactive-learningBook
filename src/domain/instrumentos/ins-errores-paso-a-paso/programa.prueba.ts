import { describe, expect, it } from 'vitest';
import { apuntar, copiar, imprimir, liberar, pedir, porQueNoVale, textoDe } from './programa.ts';
import { ESCENAS } from './escenas.ts';
import type { Programa } from './programa.ts';

describe('el programa escrito en C', () => {
  it('declara cada puntero la primera vez que le da valor y después solo lo usa', () => {
    expect(
      textoDe([
        pedir('nota', 24),
        copiar('nota', 'comprar pan'),
        apuntar('vieja', 'nota'),
        liberar('nota'),
        pedir('nota', 40),
        imprimir('vieja'),
      ]),
    ).toEqual([
      'char *nota = malloc(24);',
      'strcpy(nota, "comprar pan");',
      'char *vieja = nota;',
      'free(nota);',
      'nota = malloc(40);',
      'puts(vieja);',
    ]);
  });

  it('protege las comillas y las barras del texto', () => {
    expect(textoDe([copiar('a', 'di "hola\\"')])).toEqual(['strcpy(a, "di \\"hola\\\\\\"");']);
  });
});

describe('los programas que se pueden ejecutar', () => {
  it('valen todos los de las escenas, aunque tengan errores de memoria', () => {
    for (const { programa, contra } of ESCENAS) {
      expect(porQueNoVale(programa)).toBeNull();
      if (contra !== undefined) expect(porQueNoVale(contra.programa)).toBeNull();
    }
  });

  it.each<readonly [string, Programa, string]>([
    ['vacío', [], 'El programa no tiene ninguna línea.'],
    [
      'sin declarar',
      [pedir('a', 8), liberar('b')],
      'La línea 2 no compila: usa `b`, que no está declarado en ninguna línea anterior.',
    ],
    [
      'declarado después',
      [copiar('a', 'x'), pedir('a', 8)],
      'La línea 1 no compila: usa `a`, que no está declarado en ninguna línea anterior.',
    ],
    [
      'copiado de quien no existe',
      [apuntar('b', 'a')],
      'La línea 1 no compila: usa `a`, que no está declarado en ninguna línea anterior.',
    ],
    [
      'con un nombre que empieza por un número',
      [pedir('7a', 8)],
      'La línea 1 no compila: «7a» no puede ser el nombre de una variable.',
    ],
    [
      'con un espacio en el nombre',
      [pedir('mi nota', 8)],
      'La línea 1 no compila: «mi nota» no puede ser el nombre de una variable.',
    ],
    [
      'con una palabra de C',
      [pedir('while', 8)],
      'La línea 1 no compila: «while» no puede ser el nombre de una variable.',
    ],
    [
      'con el nombre de una función',
      [pedir('a', 8), apuntar('free', 'a')],
      'La línea 2 no compila: «free» no puede ser el nombre de una variable.',
    ],
    [
      'con medio byte',
      [pedir('a', 1.5)],
      'La línea 1 no compila: pide un número de bytes que no es entero o es negativo.',
    ],
    [
      'con bytes de menos',
      [pedir('a', -1)],
      'La línea 1 no compila: pide un número de bytes que no es entero o es negativo.',
    ],
    [
      'con un salto de línea',
      [pedir('a', 8), copiar('a', 'x\ny')],
      'La línea 2 no compila: el texto tiene un salto de línea o un cero en medio.',
    ],
  ])('no vale uno %s', (_, programa, motivo) => {
    expect(porQueNoVale(programa)).toBe(motivo);
  });

  it('valen `malloc(0)`, los nombres con guion bajo y dar valor dos veces', () => {
    expect(
      porQueNoVale([pedir('_a1', 0), pedir('_a1', 8), apuntar('otra', '_a1'), imprimir('otra')]),
    ).toBeNull();
  });
});
