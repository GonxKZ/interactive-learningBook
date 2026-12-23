import { describe, expect, test } from 'vitest';
import type { Ecuacion, Simbolo } from '../ecuacion.ts';
import { masLargo, masLargosDe } from './sitio.ts';

const simbolo = (id: string, minimo: number, maximo: number, inicial: number): Simbolo => ({
  id,
  tex: id,
  nombre: id,
  seLee: id,
  queEs: id,
  unidad: null,
  minimo,
  maximo,
  paso: 1,
  inicial,
  escala: 'lineal',
});
const escribir = { valor: String, resultado: (numero: number) => `${numero} B` };

test('el más largo es el primero de los que más letras tienen', () => {
  expect(masLargo(['a', 'bcd', 'ef', 'ghi'])).toBe('bcd');
  expect(masLargo([])).toBe('');
});

describe('masLargosDe', () => {
  test('mira todo el recorrido de cada símbolo, y no solo el valor del principio', () => {
    const { valores } = masLargosDe({ simbolos: [simbolo('a', -5, 3, 1)], calcular: () => 0 }, escribir);
    expect(valores).toEqual({ a: '-5' });
  });

  test('el resultado más largo puede salir con todos los símbolos en una punta', () => {
    const calcular = ({ a = 0, b = 0, c = 0 }: Readonly<Record<string, number>>) =>
      a === 9 && b === 0 && c === 9 ? 1_000_000 : 1;
    const simbolos: Ecuacion['simbolos'] = [
      simbolo('a', 0, 9, 1),
      simbolo('b', 0, 9, 1),
      simbolo('c', 0, 9, 1),
    ];
    const { resultado } = masLargosDe({ simbolos, calcular }, escribir);
    expect(resultado).toBe('1000000 B');
  });

  test('o a medio camino de uno solo', () => {
    const { resultado } = masLargosDe(
      {
        simbolos: [simbolo('a', 0, 9, 1), simbolo('b', 0, 9, 1)],
        calcular: ({ a = 0, b = 0 }) => (a === 1 && b === 4 ? 12345 : 1),
      },
      escribir,
    );
    expect(resultado).toBe('12345 B');
  });

  test('o de dos a la vez', () => {
    const { resultado } = masLargosDe(
      {
        simbolos: [simbolo('a', 0, 9, 1), simbolo('b', 0, 9, 1)],
        calcular: ({ a = 0, b = 0 }) => (a > 2 && a < 5 && b > 5 && b < 8 ? 12345 : 1),
      },
      escribir,
    );
    expect(resultado).toBe('12345 B');
  });

  test('el más largo puede ser uno de los que la curva se salta', () => {
    const { valores } = masLargosDe(
      { simbolos: [simbolo('a', 0, 1_000_000, 0)], calcular: () => 0 },
      { ...escribir, valor: (numero) => (numero === 5001 ? 'larguísimo' : '1') },
    );
    expect(valores).toEqual({ a: 'larguísimo' });
  });
});
