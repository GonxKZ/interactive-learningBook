import { describe, expect, it } from 'vitest';
import { lineasDe, masParecidos } from './ubicar.ts';

const capitulo = [
  'Primera línea.',
  'Un <T id="objeto">objeto</T> y una <T id="variable">variable</T>.',
  '',
  'Otra vez el <T id="objeto">objeto</T>.',
].join('\n');

describe('dónde usa un capítulo un componente', () => {
  it('da cada línea en la que aparece con ese valor', () => {
    expect(lineasDe(capitulo, 'T', 'id', 'objeto')).toEqual([2, 4]);
    expect(lineasDe(capitulo, 'T', 'id', 'variable')).toEqual([2]);
  });

  it('no confunde otro valor, otro atributo ni otro componente que empiece igual', () => {
    const texto = '<Tabla id="objeto" />\n<T clave="objeto" />\n<T id="objetos" />';
    expect(lineasDe(texto, 'T', 'id', 'objeto')).toEqual([]);
  });

  it('encuentra la etiqueta aunque ocupe varias líneas y el atributo no sea el primero', () => {
    const texto = 'Texto.\n\n<Predice\n  pregunta="¿Cuántos?"\n  id="cuantos"\n>\nCuerpo\n</Predice>';
    expect(lineasDe(texto, 'Predice', 'id', 'cuantos')).toEqual([3]);
  });

  it('entiende comillas simples, llaves y un signo mayor dentro de un valor', () => {
    const texto = [
      '<F id=\'a\' en="x > y" />',
      '<Mito n={6} />',
      '<C id={"historia-de-cpp"} a={\'mito-2\'}>C++</C>',
    ].join('\n');
    expect(lineasDe(texto, 'F', 'en', 'x > y')).toEqual([1]);
    expect(lineasDe(texto, 'Mito', 'n', '6')).toEqual([2]);
    expect(lineasDe(texto, 'C', 'a', 'mito-2')).toEqual([3]);
  });

  it('no se pierde con una etiqueta sin cerrar al final del archivo', () => {
    expect(lineasDe('<T id="x"', 'T', 'id', 'x')).toEqual([1]);
    expect(lineasDe('<T id="x', 'T', 'id', 'x')).toEqual([]);
  });
});

describe('los nombres más parecidos', () => {
  const terminos = ['vida-util', 'ambito', 'enlace', 'objeto', 'duracion-de-almacenamiento'];

  it('sugiere el que está a una o dos letras de distancia', () => {
    expect(masParecidos('vida-utl', terminos)).toEqual(['vida-util']);
    expect(masParecidos('anbito', terminos)).toEqual(['ambito']);
  });

  it('ordena de más a menos parecido y deja fuera lo que no se parece', () => {
    expect(masParecidos('enlaze', ['enlaces', 'enlace', 'entero'])).toEqual(['enlace', 'enlaces']);
    expect(masParecidos('puntero', terminos)).toEqual([]);
  });

  it('no sugiere nada si el valor existe tal cual', () => {
    expect(masParecidos('objeto', terminos)).toEqual([]);
  });
});
