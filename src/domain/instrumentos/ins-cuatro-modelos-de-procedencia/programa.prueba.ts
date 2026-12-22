import { describe, expect, it } from 'vitest';
import { MAXIMO_DE_LINEAS, escribirInstruccion, leerPrograma } from './programa.ts';

const VALIDAS = [
  'p = &x',
  'q = p + 1',
  'q = p + 12',
  'r = q - 2',
  's = r + 0',
  'a = p',
  'b = 0x1000',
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

  it.each([
    ['q=p+1', 'q = p + 1'],
    ['a=b^c', 'a = b ^ c'],
    ['*p=3', '*p = 3'],
    ['p = &x;  ', 'p = &x'],
  ])('«%s» es lo mismo que «%s»', (junto, separado) => {
    expect(leerPrograma(junto)).toEqual(leerPrograma(separado));
    expect(leerPrograma(junto)).toHaveProperty('instrucciones');
  });

  it.each([
    ['0x1000', 4096],
    ['-0x10', -16],
    ['2147483647', 2 ** 31 - 1],
    ['-2147483648', -(2 ** 31)],
  ])('lee el número %s', (escrito, numero) => {
    expect(leerPrograma(`a = ${escrito}`)).toEqual({ instrucciones: [{ clase: 'pone', en: 'a', numero }] });
  });

  it.each([
    'a = 2147483648',
    'a = -2147483649',
    'a = 1e3',
    'a = 1.5',
    'a = bb + 1',
    'a = b + 1 2',
    'p = &xy',
    'p = 1&x',
    'q = pp + 1',
    'q = p + 1z',
    'x*p = 1',
    '*p = 1 2',
    'xlee *q',
    'lee *qr',
    'p = &x;q',
  ])('«%s» no se entiende', (linea) => {
    expect(leerPrograma(linea)).toEqual({ error: `Renglón 1: «${linea}» no se entiende.` });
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
      'Caben ocho renglones como mucho.',
    ],
  ])('dice qué renglón está mal', (texto, error) => {
    expect(leerPrograma(texto)).toEqual({ error });
  });
});
