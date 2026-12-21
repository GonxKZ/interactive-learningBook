import { describe, expect, it } from 'vitest';
import { apuntar, copiar, imprimir, liberar, pedir, textoDe } from './programa.ts';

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
