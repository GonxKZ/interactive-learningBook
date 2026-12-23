import { describe, expect, it } from 'vitest';
import { cons, escribir, iguales, leer, lista, seLee } from './expresion.ts';

const leida = (texto: string) => {
  const e = leer(texto);
  if (!seLee(e)) throw new Error(e.porque);
  return e;
};

describe('leer expresiones S', () => {
  it('una lista son pares que acaban en NIL', () => {
    expect(leida('(A (B) C)')).toEqual(cons('A', cons(cons('B', 'NIL'), cons('C', 'NIL'))));
    expect(leida('()')).toBe('NIL');
    expect(leida('(A . B)')).toEqual(cons('A', 'B'));
    expect(leida('(A B . C)')).toEqual(cons('A', cons('B', 'C')));
  });

  it('la comilla es QUOTE, y las minúsculas dan igual', () => {
    expect(leida("'a")).toEqual(lista('QUOTE', 'A'));
    expect(iguales(leida("(car '(a b))"), leida('(CAR (QUOTE (A B)))'))).toBe(true);
  });

  it.each([
    ['', 'Se acaba el texto y falta algo'],
    ['(A B', 'Se acaba el texto y falta algo'],
    [')', 'Hay un paréntesis que cierra y no cierra nada'],
    ['(A) B', 'Sobra algo detrás de la expresión'],
    ['(. A)', 'Hay un punto donde tenía que haber una expresión'],
    ['(A . B C)', 'Detrás de un punto va una expresión, y luego se cierra'],
    ['('.repeat(100), 'Hay demasiados paréntesis unos dentro de otros'],
  ])('«%s» no se lee, y dice por qué', (texto, porque) => {
    expect(leer(texto)).toEqual({ tipo: 'no-se-lee', porque });
  });

  it('escribe con comilla y con los paréntesis de los parámetros', () => {
    expect(escribir(leida('(quote (a . b))'))).toBe("'(A . B)");
    expect(escribir(leida('(LAMBDA () X)'))).toBe('(LAMBDA () X)');
    expect(escribir(leida('(A () B)'))).toBe('(A NIL B)');
  });
});
