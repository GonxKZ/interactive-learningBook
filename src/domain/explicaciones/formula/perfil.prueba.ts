import { describe, expect, test } from 'vitest';
import type { Simbolo } from '../ecuacion.ts';
import { alturaDe, escalaDe, inicialesDe, perfilesDe } from './perfil.ts';

const simbolo = (id: string, resto: Partial<Simbolo> = {}): Simbolo => ({
  id,
  tex: id,
  nombre: id,
  seLee: id,
  queEs: 'Una prueba.',
  unidad: null,
  minimo: 0,
  maximo: 2,
  paso: 1,
  inicial: 1,
  escala: 'lineal',
  ...resto,
});
const division = {
  simbolos: [simbolo('a'), simbolo('b')] as const,
  calcular: ({ a = 0, b = 0 }: Readonly<Record<string, number>>) => a / b,
};

describe('los perfiles de una fórmula', () => {
  test('cada símbolo se recorre con los demás quietos', () => {
    const valores = inicialesDe(division);
    expect(valores).toEqual({ a: 1, b: 1 });
    expect(perfilesDe(division, valores)).toEqual([
      { id: 'a', recorrido: [0, 1, 2], resultados: [0, 1, 2] },
      { id: 'b', recorrido: [0, 1, 2], resultados: [Infinity, 1, 0.5] },
    ]);
  });

  test('el valor en el que se está siempre es una parada', () => {
    const [primero] = perfilesDe(division, { a: 1.5, b: 1 });
    expect(primero?.recorrido).toEqual([0, 1, 1.5, 2]);
  });

  test('un símbolo sin valor toma el inicial', () => {
    expect(perfilesDe(division, {})[0]?.recorrido).toEqual([0, 1, 2]);
  });
});

describe('la escala que comparten', () => {
  const con = (...resultados: readonly number[]) => escalaDe([{ id: 'a', recorrido: [], resultados }]);

  test('sale de cero si no hay negativos, y no cuenta lo que no es un número', () => {
    expect(con(5, 50, Infinity, NaN)).toEqual({ minimo: 0, maximo: 50, logaritmica: false });
    expect(con(-5, 50)).toEqual({ minimo: -5, maximo: 50, logaritmica: false });
    expect(con(-5, -50)).toEqual({ minimo: -50, maximo: 0, logaritmica: false });
  });

  test('es logarítmica cuando lo mayor pasa de cien veces lo menor', () => {
    expect(con(1, 100).logaritmica).toBe(false);
    expect(con(1, 101)).toEqual({ minimo: 1, maximo: 101, logaritmica: true });
    expect(con(0, 101).logaritmica).toBe(false);
  });

  test('sin ningún resultado hay una escala cualquiera', () => {
    expect(con(NaN)).toEqual({ minimo: 0, maximo: 1, logaritmica: false });
  });
});

describe('a qué altura queda un resultado', () => {
  test('lineal', () => {
    const escala = { minimo: -10, maximo: 10, logaritmica: false };
    expect([-10, 0, 10, 99].map((uno) => alturaDe(escala, uno))).toEqual([0, 0.5, 1, 1]);
    expect(alturaDe(escala, Infinity)).toBeNull();
    expect(alturaDe(escala, NaN)).toBeNull();
  });

  test('logarítmica: cada orden de magnitud sube lo mismo', () => {
    const escala = { minimo: 1, maximo: 10_000, logaritmica: true };
    expect(alturaDe(escala, 100)).toBeCloseTo(0.5);
    expect(alturaDe(escala, 0)).toBeNull();
    expect(alturaDe(escala, -1)).toBeNull();
  });

  test('si el resultado no cambia nunca, abajo', () => {
    expect(alturaDe({ minimo: 0, maximo: 0, logaritmica: false }, 0)).toBe(0);
  });
});
