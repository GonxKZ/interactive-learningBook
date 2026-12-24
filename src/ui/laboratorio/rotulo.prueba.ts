import { describe, expect, it } from 'vitest';
import { letrasPorRenglon, sitioDelRotulo } from './rotulo.ts';

describe('letrasPorRenglon', () => {
  it('en un renglón hace falta sitio para todas', () => {
    expect(letrasPorRenglon('Un búfer para todo el banco', 1)).toBe(27);
  });

  it('en dos o en tres, para el más largo de los trozos en los que se parte', () => {
    // «Un búfer para» y «todo el banco».
    expect(letrasPorRenglon('Un búfer para todo el banco', 2)).toBe(13);
    // «Un búfer», «para todo» y «el banco».
    expect(letrasPorRenglon('Un búfer para todo el banco', 3)).toBe(9);
  });

  it('una palabra que no cabe en un renglón sigue en el siguiente', () => {
    expect(letrasPorRenglon('AddressSanitizer', 1)).toBe(16);
    expect(letrasPorRenglon('AddressSanitizer', 2)).toBe(8);
  });

  it('sin texto no hace falta sitio', () => {
    expect(letrasPorRenglon('', 1)).toBe(0);
  });
});

describe('sitioDelRotulo', () => {
  it('manda el más largo de los dos, y las marcas del texto no cuentan', () => {
    expect(sitioDelRotulo(['Con `mutex`', 'Sin nada'])).toEqual({
      '--en-uno': 9,
      '--en-dos': 5,
      '--en-tres': 3,
    });
  });
});
