import { describe, expect, it } from 'vitest';
import type { Expresion } from './arbol.ts';
import { analizar } from './analizador.ts';
import { estrecha } from './estrechar.ts';
import { calificar, fundamental } from './tipos.ts';
import type { Tipo } from './tipos.ts';

/** La expresión que hay en `texto;`. */
function expresionDe(texto: string): Expresion {
  const [sentencia] = analizar(`${texto};`, 'cpp').sentencias;
  if (sentencia?.clase !== 'expresion') throw new Error(`«${texto}» no es una expresión`);
  return sentencia.expresion;
}

const de = (tipo: Tipo | string, hacia: string, texto: string | null, categoria: 'lvalue' | 'prvalue') =>
  estrecha(
    { tipo: typeof tipo === 'string' ? fundamental(tipo) : tipo, categoria, nulo: false },
    fundamental(hacia),
    texto === null ? null : expresionDe(texto),
  );

describe('un valor escrito tal cual, entre llaves', () => {
  it.each([
    ['100', 'char', 'no'],
    ['127', 'char', 'no'],
    ['128', 'char', 'sí'],
    ['255', 'unsigned char', 'no'],
    ['256', 'unsigned char', 'sí'],
    ['0377', 'unsigned char', 'no'],
    ['0400', 'unsigned char', 'sí'],
    ['0xFF', 'unsigned char', 'no'],
    ['0x1FF', 'unsigned char', 'sí'],
    ["1'000", 'char', 'sí'],
    ['1', 'bool', 'no'],
    ['2', 'bool', 'sí'],
    ['0', 'bool', 'no'],
    ['32767', 'short', 'no'],
    ['32768', 'short', 'sí'],
    ['3', 'double', 'no'],
    ['3', 'float', 'no'],
    ['3', 'unsigned int', 'no'],
    ['3', 'long', 'no'],
  ])('de %s a %s: %s', (texto, hacia, esperado) => {
    expect(de('int', hacia, texto, 'prvalue')).toBe(esperado);
  });

  it('de un número tan grande que un `float` puede no tenerlo no se dice nada', () => {
    expect(de('int', 'float', '16777216', 'prvalue')).toBe('no');
    expect(de('int', 'float', '16777217', 'prvalue')).toBe('no-se-sabe');
  });
});

describe('lo que no se sabe cuánto vale', () => {
  it.each([
    ['int', 'long', 'no'],
    ['int', 'char', 'sí'],
    ['int', 'unsigned int', 'sí'],
    ['int', 'double', 'sí'],
    ['unsigned int', 'long', 'no'],
    ['unsigned int', 'int', 'sí'],
    ['char', 'int', 'no'],
    ['bool', 'char', 'no'],
    ['double', 'int', 'sí'],
    ['double', 'float', 'sí'],
    ['float', 'double', 'no'],
    ['double', 'long double', 'no'],
  ])('una variable `%s` en un `%s`: %s', (desde, hacia, esperado) => {
    expect(de(desde, hacia, 'x', 'lvalue')).toBe(esperado);
  });

  it('una variable `const` puede ser una constante, y una cuenta también', () => {
    expect(de(calificar(fundamental('int'), ['const']), 'char', 'x', 'lvalue')).toBe('no-se-sabe');
    expect(de('int', 'char', 'x + 1', 'prvalue')).toBe('no-se-sabe');
    expect(de('int', 'char', null, 'prvalue')).toBe('no-se-sabe');
  });

  it('un puntero en un `bool` pierde algo siempre', () => {
    const puntero: Tipo = { clase: 'puntero', a: fundamental('int'), cv: [] };
    const aMiembro: Tipo = { clase: 'miembro', de: 'S', a: fundamental('int'), cv: [] };
    expect(de(puntero, 'bool', 'p', 'lvalue')).toBe('sí');
    expect(de(aMiembro, 'bool', 'p', 'lvalue')).toBe('sí');
    expect(estrecha({ tipo: puntero, categoria: 'lvalue', nulo: false }, puntero, null)).toBe('no');
  });
});
