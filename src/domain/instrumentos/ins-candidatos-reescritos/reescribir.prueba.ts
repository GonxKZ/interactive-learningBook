import { describe, expect, test } from 'vitest';
import { cualVale, escribirForma, formasDe, responder } from './reescribir.ts';
import type { Pregunta } from './reescribir.ts';

const con = (mas: Partial<Pregunta>): Pregunta => ({
  tiene: ['==', '<=>'],
  operador: '<',
  izquierda: 'a',
  derecha: 'b',
  ...mas,
});
const textos = (pregunta: Pregunta): readonly string[] =>
  formasDe(pregunta).map((forma) => escribirForma(forma, pregunta.operador));

describe('de cuántas maneras se puede escribir', () => {
  test('una comparación de orden, con `<=>`, del derecho y del revés', () => {
    expect(textos(con({}))).toEqual(['a < b', '(a <=> b) < 0', '0 < (b <=> a)']);
    expect(textos(con({ operador: '>=', izquierda: '15' }))).toEqual([
      '15 >= b',
      '(15 <=> b) >= 0',
      '0 >= (b <=> 15)',
    ]);
  });

  test('un `!=`, con `==`', () => {
    expect(textos(con({ operador: '!=' }))).toEqual(['a != b', '!(a == b)', '!(b == a)']);
  });

  test('un `==`, solo dándole la vuelta', () => {
    expect(textos(con({ operador: '==' }))).toEqual(['a == b', 'b == a']);
  });
});

describe('cuáles valen', () => {
  const valen = (pregunta: Pregunta): readonly boolean[] =>
    formasDe(pregunta).map((forma) => cualVale(forma, pregunta) === null);

  test('hace falta la función, y que el de la izquierda sea un `Altura`', () => {
    expect(valen(con({}))).toEqual([false, true, true]);
    expect(valen(con({ izquierda: '15' }))).toEqual([false, false, true]);
    expect(valen(con({ derecha: '15' }))).toEqual([false, true, false]);
    expect(
      formasDe(con({ izquierda: '15' })).map((forma) => cualVale(forma, con({ izquierda: '15' }))),
    ).toEqual(['no-es-altura', 'no-es-altura', null]);
    expect(cualVale({ que: 'escrita', llama: '<', izquierda: 'a', derecha: 'b' }, con({}))).toBe('no-la-hay');
  });

  test('si hay también un `!=`, el `==` solo sirve para lo que está escrito', () => {
    const los_dos = con({ tiene: ['==', '!='], operador: '==', izquierda: '15' });
    expect(valen(los_dos)).toEqual([false, false]);
    expect(
      cualVale(
        formasDe(los_dos)[1] ?? { que: 'escrita', llama: '==', izquierda: 'a', derecha: 'b' },
        los_dos,
      ),
    ).toBe('hay-un-distinto');
    expect(valen({ ...los_dos, izquierda: 'a' })).toEqual([true, false]);
  });
});

describe('quién contesta', () => {
  test.each([
    [{}, 'a.operator<=>(b)', 'menor', true],
    [{ operador: '>' }, 'a.operator<=>(b)', 'menor', false],
    [{ izquierda: '15' }, 'b.operator<=>(15)', 'mayor', true],
    [{ operador: '!=' }, 'a.operator==(b)', 'false', true],
    [{ operador: '==', izquierda: '15' }, 'b.operator==(15)', 'false', false],
    [{ tiene: ['<', '<=>'] }, 'a.operator<(b)', 'true', true],
  ] as const)('%j: %s', (mas, llamada, devuelve, respuesta) => {
    expect(responder(con(mas))).toMatchObject({ llamada, devuelve, respuesta });
  });

  test('sin `==`, un `==` no lo contesta nadie, aunque haya `<=>`', () => {
    expect(responder(con({ tiene: ['<=>'], operador: '==' }))).toBeNull();
    expect(responder(con({ tiene: ['<=>'], operador: '!=' }))).toBeNull();
  });
});
