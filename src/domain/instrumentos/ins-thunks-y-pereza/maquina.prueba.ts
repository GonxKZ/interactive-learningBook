import { describe, expect, it } from 'vitest';
import { arrancar, darPaso, vivas } from './maquina.ts';
import type { Estado, Estrategia } from './maquina.ts';

const PASOS = 400;
function historia(programa: string, estrategia: Estrategia): readonly Estado[] {
  const estados = [arrancar(programa, estrategia)];
  for (let van = 0; van < PASOS; van += 1) {
    const ahora = estados.at(-1);
    if (ahora === undefined || ahora.acabado) break;
    estados.push(darPaso(ahora).estado);
  }
  return estados;
}
const final = (programa: string, estrategia: Estrategia): Estado => {
  const suyo = historia(programa, estrategia).at(-1);
  if (suyo === undefined) throw new Error('No hay final');
  return suyo;
};
const operaciones = (programa: string): readonly number[] =>
  (['valor', 'nombre', 'necesidad'] as const).map((cual) => final(programa, cual).operaciones);

const DOBLE = 'doble(x) = x + x\n';
const PRIMERO = 'primero(x, y) = x\n';
const CUENTA = 'cuenta(n, a) = si n == 0 entonces a si no cuenta(n - 1, a + 1)\n';

describe('las tres dan lo mismo, con distinto trabajo', () => {
  it.each([
    [`${DOBLE}doble(3 * 4)`, 24, [2, 3, 2]],
    [`${DOBLE}doble(doble(3 * 4))`, 48, [3, 7, 3]],
    // La tabla del ejercicio «Contar operaciones de tres maneras».
    ['elige(c, a, b) = si c entonces a + a si no b\nelige(1 < 2, 3 + 4, 5 * 6)', 14, [4, 4, 3]],
    ['elige(c, a, b) = si c entonces a + a si no b\nelige(1 < 2, 3 + 4, 5)', 14, [3, 4, 3]],
  ])('%s', (programa, resultado, cuentas) => {
    for (const cual of ['valor', 'nombre', 'necesidad'] as const)
      expect(final(programa, cual).foco).toEqual({ tipo: 'valor', valor: resultado });
    expect(operaciones(programa)).toEqual(cuentas);
  });
});

describe('lo que no se usa', () => {
  it('por valor se calcula igual, y puede estropearlo todo', () => {
    const programa = `${PRIMERO}primero(2, 1 / 0)`;
    expect(final(programa, 'valor')).toMatchObject({ acabado: true, fallo: 'división por cero' });
    for (const cual of ['nombre', 'necesidad'] as const)
      expect(final(programa, cual)).toMatchObject({ fallo: null, foco: { tipo: 'valor', valor: 2 } });
  });

  it('un argumento con `!` se calcula antes, sea cual sea la manera', () => {
    const programa = `${PRIMERO}primero(2, !(1 / 0))`;
    for (const cual of ['valor', 'nombre', 'necesidad'] as const)
      expect(final(programa, cual).fallo).toBe('división por cero');
  });
});

describe('las cajas vivas', () => {
  const maximo = (programa: string, estrategia: Estrategia): number => final(programa, estrategia).maximo;

  it('por necesidad, un acumulador que nadie mira deja una fila de sumas', () => {
    expect(maximo(`${CUENTA}cuenta(4, 0)`, 'valor')).toBe(2);
    expect(maximo(`${CUENTA}cuenta(4, 0)`, 'necesidad')).toBe(7);
    expect(maximo(`${CUENTA}cuenta(9, 0)`, 'necesidad')).toBe(12);
    expect(maximo(`${CUENTA}cuenta(9, 0)`, 'valor')).toBe(2);
  });

  it('y forzándolo en cada vuelta se arregla', () => {
    const forzada = 'cuenta(n, a) = si n == 0 entonces a si no cuenta(n - 1, !(a + 1))\ncuenta(9, 0)';
    expect(maximo(forzada, 'necesidad')).toBeLessThanOrEqual(3);
    expect(final(forzada, 'necesidad').foco).toEqual({ tipo: 'valor', valor: 9 });
  });

  it('una caja pendiente guarda las que necesita, y al calcularse las suelta', () => {
    const estados = historia(`${CUENTA}cuenta(2, 0)`, 'necesidad');
    const alFinal = estados.map((estado) => vivas(estado).map(({ nombre, valor }) => [nombre, valor]));
    expect(alFinal[0]).toEqual([]);
    expect(alFinal[1]).toEqual([
      ['n', 2],
      ['a', 0],
    ]);
    // `n` hace falta y se calcula. `a` se queda sin hacer y sigue señalando a la de antes.
    expect(Math.max(...alFinal.map(({ length }) => length))).toBe(5);
    expect(alFinal.at(-1)).toEqual([]);
  });
});

describe('cada paso es una operación o una llamada', () => {
  it('por necesidad, un argumento compartido se calcula una vez y queda en su caja', () => {
    const [, llamada, calculada, acabada] = historia(`${DOBLE}doble(3 * 4)`, 'necesidad');
    expect(llamada).toMatchObject({ operaciones: 0, cajas: [{ nombre: 'x', valor: null }] });
    expect(calculada).toMatchObject({ operaciones: 1, cajas: [{ nombre: 'x', valor: 12 }] });
    expect(acabada).toMatchObject({ operaciones: 2, acabado: true, foco: { valor: 24 } });
  });

  it('por nombre se calcula cada vez, y la caja sigue pendiente', () => {
    const [, , primera, segunda, acabada] = historia(`${DOBLE}doble(3 * 4)`, 'nombre');
    expect(primera).toMatchObject({ operaciones: 1, cajas: [{ valor: null }] });
    expect(segunda).toMatchObject({ operaciones: 2 });
    expect(acabada).toMatchObject({ operaciones: 3, acabado: true });
  });
});

it('un programa que no acaba no acaba', () => {
  const estados = historia('f(x) = f(x)\nf(1)', 'necesidad');
  expect(estados).toHaveLength(PASOS + 1);
  expect(estados.at(-1)?.maximo).toBe(1);
});

it('un programa que no se entiende no llega a empezar', () => {
  expect(arrancar('f(', 'valor').acabado).toBe(true);
});

it('una cuenta que no se puede hacer lo para todo', () => {
  expect(final('1 + (2 < 3)', 'necesidad')).toMatchObject({ acabado: true, fallo: 'eso no es un número' });
  expect(final('si 1 entonces 2 si no 3', 'necesidad').fallo).toBe('eso no es un sí o un no');
});
