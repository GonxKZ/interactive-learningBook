import { describe, expect, it } from 'vitest';
import { analizarMarcado, aTextoPlano, escribirMarcado, terminosMencionados } from './marcado.ts';

describe('marcado de los textos en datos', () => {
  it('reconoce cada marca y conserva el texto que las separa', () => {
    expect(analizarMarcado('Un `int` **no** es *siempre* [[alineacion|de 4 bytes]], [[abi]].')).toEqual([
      { clase: 'texto', texto: 'Un ' },
      { clase: 'codigo', texto: 'int' },
      { clase: 'texto', texto: ' ' },
      { clase: 'fuerza', texto: 'no' },
      { clase: 'texto', texto: ' es ' },
      { clase: 'enfasis', texto: 'siempre' },
      { clase: 'texto', texto: ' ' },
      { clase: 'termino', id: 'alineacion', texto: 'de 4 bytes' },
      { clase: 'texto', texto: ', ' },
      { clase: 'termino', id: 'abi', texto: null },
      { clase: 'texto', texto: '.' },
    ]);
  });

  it('dentro del código no hay más marcas: los punteros no son énfasis', () => {
    expect(analizarMarcado('`char **argv` y `a * b * c`')).toEqual([
      { clase: 'codigo', texto: 'char **argv' },
      { clase: 'texto', texto: ' y ' },
      { clase: 'codigo', texto: 'a * b * c' },
    ]);
  });

  it('una marca sin cerrar es texto corriente', () => {
    expect(analizarMarcado('2 * 3 y `sin cerrar')).toEqual([
      { clase: 'texto', texto: '2 * 3 y `sin cerrar' },
    ]);
    expect(analizarMarcado('')).toEqual([]);
  });

  it('escribe cada clase de fragmento con su marca', () => {
    const fuente = 'a `b` **c** *d* [[e]] [[f|g]]';
    expect(escribirMarcado(analizarMarcado(fuente))).toBe(fuente);
  });

  it('en texto plano, un término sin rótulo toma su nombre de la ontología', () => {
    const nombrar = (id: string): string => (id === 'abi' ? 'interfaz binaria' : id);
    expect(aTextoPlano('La [[abi]] fija *la* [[pila|pila]].', nombrar)).toBe(
      'La interfaz binaria fija la pila.',
    );
  });

  it('lista los términos mencionados, en orden y con repeticiones', () => {
    expect(terminosMencionados('[[a]] [[b|x]] [[a]]')).toEqual(['a', 'b', 'a']);
  });
});
