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
  ejemplo: { valores: { a: 1.5 }, desarrollo: [] },
};

describe('los perfiles de una fórmula', () => {
  test('cada símbolo se recorre con los demás quietos', () => {
    const valores = inicialesDe(division);
    expect(valores).toEqual({ a: 1, b: 1 });
    expect(perfilesDe(division, valores)).toEqual([
      { id: 'a', recorrido: [0, 1, 1.5, 2], resultados: [0, 1, 1.5, 2], seDibuja: true },
      { id: 'b', recorrido: [0, 1, 2], resultados: [Infinity, 1, 0.5], seDibuja: true },
    ]);
  });

  test('las paradas no cambian al mover el símbolo, y las del ejemplo están entre ellas', () => {
    expect(perfilesDe(division, { a: 0, b: 2 })[0]).toEqual({
      id: 'a',
      recorrido: [0, 1, 1.5, 2],
      resultados: [0, 0.5, 0.75, 1],
      seDibuja: true,
    });
  });
});

describe('si la curva se puede dibujar', () => {
  const curva = (calcular: (a: number) => number, resto: Partial<Simbolo> = {}) => {
    const formula = {
      simbolos: [simbolo('a', { maximo: 1_000_000, ...resto })] as const,
      calcular: ({ a = 0 }: Readonly<Record<string, number>>) => calcular(a),
      ejemplo: { valores: {}, desarrollo: [] },
    };
    return perfilesDe(formula, { a: 1 })[0]?.seDibuja;
  };

  test('un resto que da muchas vueltas entre dos paradas, no', () => {
    expect(curva((a) => a % 512)).toBe(false);
    expect(curva((a) => 512 - (a % 512))).toBe(false);
  });

  test('si se pasa por todos los valores, sí', () => {
    expect(curva((a) => a % 7, { maximo: 100 })).toBe(true);
  });

  test('una curva suave, un escalón, un pico suelto o una división por cero, sí', () => {
    expect(curva((a) => a * a)).toBe(true);
    expect(curva((a) => Math.ceil(a / 100_000))).toBe(true);
    expect(curva((a) => (a > 502_000 && a < 503_000 ? 1 : 0))).toBe(true);
    expect(curva((a) => 1 / (a - 500_000))).toBe(true);
  });
});

describe('la escala que comparten', () => {
  const con = (...resultados: readonly number[]) =>
    escalaDe([{ id: 'a', recorrido: [], resultados, seDibuja: true }]);

  test('sale de cero si no hay negativos, y no cuenta lo que no es un número', () => {
    expect(con(5, 50, Infinity, NaN)).toEqual({ minimo: 0, maximo: 50, desde: null });
    expect(con(-5, 50)).toEqual({ minimo: -5, maximo: 50, desde: null });
    expect(con(-5, -50)).toEqual({ minimo: -50, maximo: 0, desde: null });
  });

  test('va de diez en diez cuando más de un tercio no se distinguiría del cero', () => {
    expect(con(1, 200, 200).desde).toBeNull();
    expect(con(1, 200)).toEqual({ minimo: 1, maximo: 200, desde: 1 });
    expect(con(1.5, 200, 200, 1, 200).desde).toBe(1);
    expect(con(2, 200).desde).toBeNull();
    expect(con(-0.5, 0, 200)).toEqual({ minimo: -0.5, maximo: 200, desde: 0.5 });
  });

  test('no cuenta las curvas que no se dibujan, salvo que no haya otra', () => {
    const perfil = (tope: number, seDibuja: boolean) => ({
      id: 'a',
      recorrido: [],
      resultados: [tope],
      seDibuja,
    });
    expect(escalaDe([perfil(5, true), perfil(50, false)]).maximo).toBe(5);
    expect(escalaDe([perfil(50, false)]).maximo).toBe(50);
  });

  test('sin ningún resultado, o si todos son cero, hay una escala cualquiera', () => {
    expect(con(NaN)).toEqual({ minimo: 0, maximo: 1, desde: null });
    expect(con(0, 0)).toEqual({ minimo: 0, maximo: 1, desde: null });
  });
});

describe('a qué altura queda un resultado', () => {
  test('lineal', () => {
    const escala = { minimo: -10, maximo: 10, desde: null };
    expect([-10, 0, 10, 99].map((uno) => alturaDe(escala, uno))).toEqual([0, 0.5, 1, 1]);
    expect(alturaDe(escala, Infinity)).toBeNull();
    expect(alturaDe(escala, NaN)).toBeNull();
  });

  test('de diez en diez: cada orden de magnitud sube lo mismo', () => {
    const escala = { minimo: 1, maximo: 10_000, desde: 1 };
    expect([1, 10, 100, 10_000].map((uno) => alturaDe(escala, uno))).toEqual([0, 0.25, 0.5, 1]);
  });

  test('con negativos, el cero queda en medio y los dos lados se miden igual', () => {
    const escala = { minimo: -100, maximo: 100, desde: 1 };
    const [a = 0, b = 0, c = 0, d = 0, e = 0] = [-100, -10, 0, 10, 100].map(
      (uno) => alturaDe(escala, uno) ?? -1,
    );
    expect([a, c, e]).toEqual([0, 0.5, 1]);
    expect(b).toBeCloseTo(1 - d);
    expect(d).toBeCloseTo(5 / 6);
  });

  test('si el resultado no cambia nunca, abajo', () => {
    expect(alturaDe({ minimo: 0, maximo: 0, desde: null }, 0)).toBe(0);
  });
});
