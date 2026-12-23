import { describe, expect, it } from 'vitest';
import { escribirCarpeta, leerCarpeta } from './carpeta-escrita.ts';
import { mesaDelArbol } from './instrumento.ts';

const error = (texto: string): string => {
  const leida = leerCarpeta(texto);
  return 'error' in leida ? leida.error : 'se entiende';
};

describe('la carpeta escrita en papel', () => {
  it('un archivo por renglón, con sus líneas entre barras', () => {
    const archivos = [
      { nombre: 'frutas.txt', lineas: ['pera', 'uva'] },
      { nombre: 'nada', lineas: [] },
    ];
    expect(escribirCarpeta(archivos)).toBe('frutas.txt: pera / uva\nnada:');
    expect(leerCarpeta('frutas.txt: pera / uva\nnada:')).toEqual(archivos);
    expect(leerCarpeta('\n frutas.txt :pera/uva / \n\nnada\n')).toEqual(archivos);
    expect(leerCarpeta('')).toEqual([]);
  });

  it('las de todas las escenas se escriben y se vuelven a leer iguales', () => {
    for (const { configuracion } of mesaDelArbol.escenarios)
      expect(leerCarpeta(escribirCarpeta(configuracion.archivos))).toEqual(configuracion.archivos);
  });

  it.each([
    ['a\nb\nc\nd', 'Caben 3 archivos como mucho.'],
    ['a\na: 1', 'Hay dos archivos que se llaman `a`.'],
    ['mi carta: hola', '«mi carta» no vale como nombre. Son 12 letras, cifras, puntos o guiones como mucho.'],
    [': hola', '«» no vale como nombre. Son 12 letras, cifras, puntos o guiones como mucho.'],
    [
      'unnombrelargo: a',
      '«unnombrelargo» no vale como nombre. Son 12 letras, cifras, puntos o guiones como mucho.',
    ],
    [`a: ${'x/'.repeat(9)}`, 'En `a` caben 8 líneas como mucho.'],
    ['a: una línea muy larga', '«una línea muy larga» es demasiado larga. Caben 12 letras por línea.'],
  ])('«%s» dice qué falla', (texto, dicho) => {
    expect(error(texto)).toBe(dicho);
  });
});
