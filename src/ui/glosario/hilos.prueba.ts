import { describe, expect, it } from 'vitest';
import { cruces, desenredar, trazar } from './hilos.ts';

/** `x: 'a b'` quiere decir que «x» necesita «a» y «b». */
const necesitaDe =
  (apoyos: Readonly<Record<string, string>>) =>
  (id: string): readonly string[] =>
    (apoyos[id] ?? '').split(' ').filter((otra) => otra !== '');

describe('desenredar los hilos', () => {
  it('pone cada palabra encima de las suyas', () => {
    const capas = [
      ['a', 'b', 'c'],
      ['x', 'y', 'z'],
    ];
    const necesita = necesitaDe({ x: 'c', y: 'b', z: 'a' });
    expect(cruces(capas, necesita)).toBe(3);
    const mejor = desenredar(capas, necesita);
    expect(cruces(mejor, necesita)).toBe(0);
    expect(mejor.map((capa) => capa.toSorted())).toEqual(capas);
  });

  it('si ya no se cruza ninguno, no toca nada', () => {
    const capas = [['a', 'b'], ['x', 'y'], ['z']];
    expect(desenredar(capas, necesitaDe({ x: 'a', y: 'b', z: 'x y' }))).toEqual(capas);
  });

  it('una palabra sin hilos se queda más o menos donde estaba', () => {
    const capas = [
      ['a', 'b'],
      ['x', 'suelta', 'y'],
    ];
    expect(desenredar(capas, necesitaDe({ x: 'a', y: 'b' }))).toEqual(capas);
  });
});

describe('el trazo de un hilo', () => {
  const caja = (x: number, y: number) => ({ x, y, ancho: 40, alto: 20 });

  it('sale por arriba de la que hace falta y llega por debajo a la que la necesita', () => {
    expect(trazar(caja(0, 100), caja(200, 0))).toBe('M20 100C20 60 220 60 220 20');
  });

  it('entre dos de la misma fila pasa por debajo de las dos', () => {
    expect(trazar(caja(0, 0), caja(100, 4))).toBe('M20 20C20 46 120 46 120 24');
  });
});
