import { fc, test } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import {
  partir,
  todosLosArboles,
  trozo,
} from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/cuentas.ts';
import { planoDelArbol } from './plano.ts';

it('en `10 - 2 * 5`, la cuenta de encima junta la de debajo con el número que sobra', () => {
  const [resta] = todosLosArboles(0, 2);
  if (resta === undefined) throw new Error('hay dos');
  const { nudos, ramas, huecos } = planoDelArbol(resta, 2);
  expect(nudos.map(({ operador, x, hondo }) => [operador, x, hondo])).toEqual([
    [0, 1.5, 0],
    [1, 3.5, 1],
  ]);
  expect(ramas.map(({ desde, hasta }) => [desde, hasta])).toEqual([
    [
      [1.5, 0],
      [0.5, 2],
    ],
    [
      [1.5, 0],
      [3.5, 1],
    ],
    [
      [3.5, 1],
      [2.5, 2],
    ],
    [
      [3.5, 1],
      [4.5, 2],
    ],
  ]);
  expect(huecos).toEqual([]);
});

test.prop([fc.integer({ min: 1, max: 4 }), fc.array(fc.nat({ max: 3 }), { maxLength: 4 })])(
  'dos ramas no se cruzan, y cada operador está encima del suyo',
  (operadores, elegidos) => {
    const arbol = elegidos.reduce((va, uno) => partir(va, uno) ?? va, trozo(0, operadores));
    const { nudos, huecos, ramas } = planoDelArbol(arbol, operadores);
    expect(new Set(nudos.map(({ x }) => x)).size).toBe(nudos.length);
    // Entre los puestos y los que esperan están todos, una vez cada uno.
    const todos = [
      ...nudos.map(({ operador }) => operador),
      ...huecos.flatMap(({ caben }) => caben.map((c) => c.operador)),
    ];
    expect(todos.sort()).toEqual(Array.from({ length: operadores }, (_, i) => i));
    // Una rama va por encima de lo que junta: lo que baje por en medio cuelga de más arriba.
    for (const { desde, hasta } of ramas) {
      const [izquierda, derecha] = [Math.min(desde[0], hasta[0]), Math.max(desde[0], hasta[0])];
      const cruzan = ramas.filter(
        (otra) =>
          otra.hasta[0] > izquierda &&
          otra.hasta[0] < derecha &&
          otra.desde[1] < desde[1] &&
          otra.hasta[1] > desde[1],
      );
      expect(cruzan).toEqual([]);
    }
    for (const { hondo } of [...nudos, ...huecos]) expect(hondo).toBeLessThan(operadores);
  },
);
