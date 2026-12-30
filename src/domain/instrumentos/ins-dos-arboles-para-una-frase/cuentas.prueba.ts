import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  cuantosArboles,
  elQueMasVale,
  escribirArbol,
  escribirFrase,
  estaEntero,
  leerFrase,
  OPERADORES,
  partir,
  puedeAcabarEn,
  todosLosArboles,
  trozo,
  vale,
} from './cuentas.ts';
import type { Frase } from './cuentas.ts';

const leida = (texto: string): Frase => {
  const frase = leerFrase(texto);
  if ('error' in frase) throw new Error(frase.error);
  return frase;
};
const deLaFrase = (texto: string): readonly string[] => {
  const frase = leida(texto);
  return todosLosArboles(0, frase.operadores.length).map(
    (arbol) => `${escribirArbol(frase, arbol)} = ${vale(frase, arbol) ?? 'nada'}`,
  );
};

const frase = fc.integer({ min: 1, max: 4 }).chain((operadores) =>
  fc.record({
    numeros: fc.array(fc.integer({ min: 0, max: 99 }), {
      minLength: operadores + 1,
      maxLength: operadores + 1,
    }),
    operadores: fc.array(fc.constantFrom(...OPERADORES), { minLength: operadores, maxLength: operadores }),
  }),
);

describe('lo que se escribe', () => {
  it.each([
    ['10 - 2 * 5', { numeros: [10, 2, 5], operadores: ['-', '*'] }],
    ['1+2', { numeros: [1, 2], operadores: ['+'] }],
  ])('%s se parte en números y operadores', (texto, partida) => {
    expect(leerFrase(texto)).toEqual(partida);
  });

  it.each(['', '7', '1 +', '+ 1 2', '1 + + 2', '1 2 + 3', '1 + x', '1000 + 2', '1+1+1+1+1+1'])(
    'de «%s» se dice qué le pasa',
    (texto) => {
      expect(leerFrase(texto)).toHaveProperty('error');
    },
  );

  test.prop([frase])('escrita y leída es la misma', (una) => {
    expect(leerFrase(escribirFrase(una))).toEqual(una);
  });
});

describe('los árboles', () => {
  it('los de `10 - 2 * 5` son los del ejemplo del capítulo, en el mismo orden', () => {
    const { pasos } = z
      .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
      .parse(JSON.parse(readFileSync('ejemplos/gramaticas/de-l/resultados.json', 'utf8')));
    const salida = pasos.find(({ id }) => id === 'dos-arboles')?.salida ?? '';
    const valen = [...salida.matchAll(/^vale (-?\d+)$/gmu)].map(([, cuanto]) => cuanto);
    expect(valen).toHaveLength(2);
    expect(deLaFrase('10 - 2 * 5')).toEqual([
      `10 - (2 * 5) = ${valen[0] ?? ''}`,
      `(10 - 2) * 5 = ${valen[1] ?? ''}`,
    ]);
  });

  it('de los cinco de `10 - 2 * 5 - 3`, el que más vale es 37 y los demás no llegan a la mitad', () => {
    expect(deLaFrase('10 - 2 * 5 - 3')).toEqual([
      '10 - (2 * (5 - 3)) = 6',
      '10 - ((2 * 5) - 3) = 3',
      '(10 - 2) * (5 - 3) = 16',
      '(10 - (2 * 5)) - 3 = -3',
      '((10 - 2) * 5) - 3 = 37',
    ]);
    const una = leida('10 - 2 * 5 - 3');
    const mejor = elQueMasVale(una, todosLosArboles(0, 3));
    expect(mejor === null ? '' : escribirArbol(una, mejor)).toBe('((10 - 2) * 5) - 3');
    expect(elQueMasVale(leida('1 / 0'), todosLosArboles(0, 1))).toBeNull();
  });

  it('una división se guarda exacta, y entre cero no vale nada', () => {
    expect(deLaFrase('7 / 2')).toEqual(['7 / 2 = 7/2']);
    expect(deLaFrase('4 / 6 * 3')).toEqual(['4 / (6 * 3) = 2/9', '(4 / 6) * 3 = 2']);
    expect(deLaFrase('1 / 0 + 1')).toEqual(['1 / (0 + 1) = 1', '(1 / 0) + 1 = nada']);
  });

  test.prop([frase])(
    'salen tantos como dice Catalan, todos distintos y con la frase entera debajo',
    (una) => {
      const arboles = todosLosArboles(0, una.operadores.length);
      expect(arboles).toHaveLength(cuantosArboles(una.operadores.length));
      const escritos = arboles.map((arbol) => escribirArbol(una, arbol));
      expect(new Set(escritos).size).toBe(arboles.length);
      for (const uno of escritos) expect(uno.replaceAll(/[()]/gu, '')).toBe(escribirFrase(una));
    },
  );

  test.prop([frase])(
    'sumando solo, o multiplicando solo, todos valen lo mismo',
    ({ numeros, operadores }) => {
      for (const operador of ['+', '*'] as const) {
        const una = { numeros, operadores: operadores.map(() => operador) };
        const valores = todosLosArboles(0, operadores.length).map((arbol) => vale(una, arbol));
        expect(new Set(valores).size).toBe(1);
      }
    },
  );

  test.prop([frase, fc.array(fc.nat({ max: 3 }), { maxLength: 12 })])(
    'eligiendo operadores en cualquier orden se llega siempre a uno de ellos',
    (una, elegidos) => {
      const cuantos = una.operadores.length;
      const orden = [...elegidos, ...una.operadores.keys()];
      const arbol = orden.reduce((va, operador) => partir(va, operador) ?? va, trozo(0, cuantos));
      expect(estaEntero(arbol)).toBe(true);
      const suyos = todosLosArboles(0, cuantos).filter((otro) => puedeAcabarEn(arbol, otro));
      expect(suyos).toEqual([arbol]);
    },
  );
});
