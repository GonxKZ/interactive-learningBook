import { describe, expect, it } from 'vitest';
import { MAXIMO_DE_LINEAS, escribirInstruccion, leerPrograma } from './programa.ts';

const VALIDAS = [
  'p = &x',
  'q = p + 1',
  'r = q - 2',
  's = r + 0',
  'a = p',
  'b = 4096',
  'c = a + b',
  'd = c - 4',
  'a = b ^ c',
  'a = a | 1',
  'a = a & -2',
  'p = a',
  '*p = 11',
  'lee *q',
];

describe('el lenguaje en el que se escriben los programas', () => {
  it.each(VALIDAS)('«%s» se lee y se vuelve a escribir igual', (linea) => {
    const programa = leerPrograma(linea);
    if ('error' in programa) throw new Error(programa.error);
    expect(programa.instrucciones.map(escribirInstruccion)).toEqual([linea]);
  });

  it('admite espacios de más, punto y coma y renglones vacíos', () => {
    const programa = leerPrograma('  p=&x ;\n\n *p  =  3;\n');
    if ('error' in programa) throw new Error(programa.error);
    expect(programa.instrucciones.map(escribirInstruccion)).toEqual(['p = &x', '*p = 3']);
  });

  it('lee números en hexadecimal', () => {
    const programa = leerPrograma('a = 0x1000');
    if ('error' in programa) throw new Error(programa.error);
    expect(programa.instrucciones).toEqual([{ clase: 'pone', en: 'a', numero: 4096 }]);
  });

  it.each([
    ['p = &z', 'Renglón 1: «p = &z» no se entiende.'],
    ['p = &x\np = q + r', 'Renglón 2: «p = q + r» no se entiende.'],
    ['p = q', 'Renglón 1: «p = q» no se entiende.'],
    ['*a = 1', 'Renglón 1: «*a = 1» no se entiende.'],
    ['', 'Falta el programa.'],
    [
      Array(MAXIMO_DE_LINEAS + 1)
        .fill('p = &x')
        .join('\n'),
      'Caben doce renglones como mucho.',
    ],
  ])('dice qué renglón está mal', (texto, error) => {
    expect(leerPrograma(texto)).toEqual({ error });
  });
});
