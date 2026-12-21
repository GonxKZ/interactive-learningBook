import { describe, expect, it } from 'vitest';
import { parecido } from './parecido.ts';

describe('parecido', () => {
  const terminos = ['linea-de-cache', 'marco-de-pagina', 'pila', 'tlb'];

  it('encuentra el nombre al que le sobra, le falta o le cambia alguna letra', () => {
    expect(parecido('linia-de-cache', terminos)).toBe('linea-de-cache');
    expect(parecido('linea-cache', terminos)).toBe('linea-de-cache');
    expect(parecido('marcos-de-paginas', terminos)).toBe('marco-de-pagina');
    expect(parecido('pilas', terminos)).toBe('pila');
    expect(parecido('pil', terminos)).toBe('pila');
    expect(parecido('monton', terminos)).toBeNull();
  });

  it('dos letras vecinas al revés son una sola errata', () => {
    expect(parecido('cahce', ['cache'])).toBe('cache');
    expect(parecido('acbde', ['abcde'])).toBe('abcde');
    expect(parecido('ab', ['ba'])).toBeNull();
    expect(parecido('adcb', ['abcd'])).toBeNull();
  });

  it('las tildes, las mayúsculas y los espacios no son erratas', () => {
    expect(parecido('Línea de caché', terminos)).toBe('linea-de-cache');
    expect(parecido('TLB', terminos)).toBe('tlb');
  });

  it('el que es igual salvo en las tildes gana a uno que va antes y se parece', () => {
    expect(parecido('pása', ['pas', 'pasa', 'pasas'])).toBe('pasa');
  });

  it('una errata por cada cuatro letras, y ni una más', () => {
    expect(parecido('abcd', ['abce'])).toBe('abce');
    expect(parecido('abcd', ['abef'])).toBeNull();
    expect(parecido('abcdefgh', ['abcdefxy'])).toBe('abcdefxy');
    expect(parecido('abcdefgh', ['abcdexyz'])).toBeNull();
    expect(parecido('abc', ['abd'])).toBeNull();
  });

  it('entre varios, el más cercano; y si empatan, el primero por orden alfabético', () => {
    expect(parecido('abcdefgh', ['abcdefxy', 'abcdefgx'])).toBe('abcdefgx');
    expect(parecido('abcd', ['xbcd', 'abcx'])).toBe('abcx');
  });

  it('sin candidatos no hay consejo', () => {
    expect(parecido('pila', [])).toBeNull();
  });
});
