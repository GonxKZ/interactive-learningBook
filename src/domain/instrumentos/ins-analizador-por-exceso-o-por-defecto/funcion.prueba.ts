import { describe, expect, it } from 'vitest';
import type { Condicion, Funcion } from './funcion.ts';
import { entradaQueFalla, seCumple } from './funcion.ts';

describe('las condiciones', () => {
  it.each<[Condicion['signo'], readonly boolean[]]>([
    ['<', [true, false, false]],
    ['==', [false, true, false]],
    ['>=', [false, true, true]],
  ])('«%s 5» con 4, 5 y 6', (signo, esperadas) => {
    expect([4, 5, 6].map((n) => seCumple({ variable: 'n', signo, valor: 5 }, n))).toEqual(esperadas);
  });
});

it('se prueban todas las entradas, también la última', () => {
  const funcion: Funcion = {
    id: 'al-final',
    nombre: 'al_final',
    variable: 'x',
    entradas: [{ nombre: 'n', desde: 0, hasta: 9, prueba: 0 }],
    cuerpo: [
      {
        tipo: 'si',
        condicion: { variable: 'n', signo: '==', valor: 9 },
        entonces: [{ tipo: 'usa' }],
        sino: [],
      },
    ],
  };
  expect(entradaQueFalla(funcion)).toEqual({ n: 9 });
});
