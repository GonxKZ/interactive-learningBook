import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from './biblioteca.ts';
import { defectosDeTablero } from './red.ts';
import { contiene, cubreMinima, enNand, juntar, primosDe, productosDe, simplificar } from './simplificar.ts';
import { tablaDe } from './tabla.ts';

describe('un producto es una fila en la que algunas entradas dan igual', () => {
  it('cubre las filas que coinciden en lo que fija', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter((fila) => contiene('1-0', fila))).toEqual([4, 6]);
    expect(contiene('--', 3)).toBe(true);
  });

  it('dos que solo se diferencian en una entrada se juntan en uno que no la mira', () => {
    expect(juntar('011', '111')).toBe('-11');
    expect(juntar('0-1', '1-1')).toBe('--1');
  });

  it.each([
    ['011', '100'],
    ['011', '011'],
    ['0-1', '011'],
    ['0-1', '00-'],
  ])('%s y %s no se juntan', (uno, otro) => {
    expect(juntar(uno, otro)).toBeNull();
  });
});

describe('simplificar', () => {
  it('la receta da un producto por cada fila que vale 1', () => {
    expect(productosDe([0, 1, 1, 0])).toEqual(['01', '10']);
  });

  it('la mayoría de tres pasa de cuatro productos a tres de dos entradas', () => {
    const mayoria = [0, 0, 0, 1, 0, 1, 1, 1];
    expect(productosDe(mayoria)).toEqual(['011', '101', '110', '111']);
    expect(primosDe(mayoria)).toEqual(['-11', '1-1', '11-']);
    expect(simplificar(mayoria)).toEqual(['-11', '1-1', '11-']);
  });

  it('en la O exclusiva no hay nada que juntar', () => {
    expect(simplificar([0, 1, 1, 0])).toEqual(['01', '10']);
  });

  it('no se queda con un producto que los demás ya cubren', () => {
    const conSobrante = [0, 1, 0, 1, 0, 0, 1, 1];
    expect(primosDe(conSobrante)).toEqual(['-11', '0-1', '11-']);
    expect(simplificar(conSobrante)).toEqual(['0-1', '11-']);
  });

  it('una tabla que es siempre 0 no tiene productos, y una que es siempre 1 tiene uno que no mira nada', () => {
    expect(simplificar([0, 0, 0, 0])).toEqual([]);
    expect(simplificar([1, 1, 1, 1])).toEqual(['--']);
  });

  it('elige siempre el menor número de productos posible', () => {
    // Una tabla en la que coger primero el que más cubre sale mal.
    const primos = ['a', 'b', 'c'];
    const cubre: Readonly<Record<string, readonly number[]>> = {
      a: [1, 2, 3, 4],
      b: [1, 2, 5],
      c: [3, 4, 6],
    };
    expect(
      cubreMinima(primos, [1, 2, 3, 4, 5, 6], (primo, fila) => cubre[primo]?.includes(fila) ?? false),
    ).toEqual(['b', 'c']);
  });
});

describe('enNand', () => {
  it('construye con NAND las 256 tablas de tres entradas, y todas salen bien', () => {
    for (let numero = 0; numero < 256; numero += 1) {
      const columna = Array.from({ length: 8 }, (_, fila) => (numero >> fila) & 1);
      const tablero = enNand(['a', 'b', 'c'], simplificar(columna));
      expect(defectosDeTablero(tablero, BIBLIOTECA)).toEqual([]);
      expect(tablaDe(tablero, BIBLIOTECA).map(({ salidas }) => salidas[0])).toEqual(columna);
    }
  });
});
