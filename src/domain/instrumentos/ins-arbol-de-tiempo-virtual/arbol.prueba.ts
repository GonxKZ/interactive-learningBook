import { describe, expect, it } from 'vitest';
import { alturaNegra, cumpleSusReglas, insertar } from './arbol.ts';
import type { Arbol, Nodo } from './arbol.ts';

/** `(1r 2n (3r 4n ·))`: izquierda, clave con su color y derecha. */
const dibujar = (arbol: Arbol<string>): string =>
  arbol === null
    ? '·'
    : arbol.izquierdo === null && arbol.derecho === null
      ? `${String(arbol.clave)}${arbol.rojo ? 'r' : 'n'}`
      : `(${dibujar(arbol.izquierdo)} ${String(arbol.clave)}${arbol.rojo ? 'r' : 'n'} ${dibujar(arbol.derecho)})`;
const plantar = (...claves: readonly number[]): Arbol<string> =>
  claves.reduce<Arbol<string>>((arbol, clave) => insertar(arbol, clave, ''), null);

const hoja = (clave: number, rojo: boolean): Nodo<string> => ({
  clave,
  rojo,
  valor: '',
  izquierdo: null,
  derecho: null,
});

describe('insertar', () => {
  it.each([
    ['uno solo es la raíz, y es negra', [5], '5n'],
    ['el segundo cuelga en rojo', [5, 3], '(3r 5n ·)'],
    ['izquierda y otra vez izquierda', [3, 2, 1], '(1n 2n 3n)'],
    ['izquierda y derecha', [3, 1, 2], '(1n 2n 3n)'],
    ['derecha e izquierda', [1, 3, 2], '(1n 2n 3n)'],
    ['derecha y otra vez derecha', [1, 2, 3], '(1n 2n 3n)'],
    ['cinco seguidos no hacen una lista', [1, 2, 3, 4, 5], '(1n 2n (3n 4r 5n))'],
  ])('%s', (_, claves, esperado) => {
    expect(dibujar(plantar(...claves))).toBe(esperado);
  });
});

describe('la altura negra', () => {
  it('cuenta los negros de cualquier camino', () => {
    expect(alturaNegra(null)).toBe(0);
    expect(alturaNegra(plantar(1, 2, 3))).toBe(2);
    expect(alturaNegra({ ...hoja(2, false), izquierdo: hoja(1, true) })).toBe(1);
  });

  it('se niega si hay dos rojos seguidos o si un lado tiene más negros', () => {
    expect(alturaNegra({ ...hoja(2, true), izquierdo: hoja(1, true) })).toBeNull();
    expect(alturaNegra({ ...hoja(2, true), derecho: hoja(3, true) })).toBeNull();
    expect(alturaNegra({ ...hoja(2, false), izquierdo: hoja(1, false) })).toBeNull();
    expect(alturaNegra({ ...hoja(2, false), derecho: hoja(3, false) })).toBeNull();
    const roto = { ...hoja(2, true), izquierdo: hoja(1, true), derecho: hoja(3, true) };
    expect(alturaNegra({ ...hoja(5, false), izquierdo: roto, derecho: roto })).toBeNull();
  });
});

describe('las reglas del árbol', () => {
  it.each<[string, Arbol<string>]>([
    ['vacío', null],
    ['con uno solo', plantar(5)],
    ['con varios', plantar(4, 1, 3, 2, 5)],
    ['con dos claves iguales', plantar(2, 2)],
  ])('las cumple uno %s', (_, arbol) => {
    expect(cumpleSusReglas(arbol)).toBe(true);
  });

  it.each<[string, Arbol<string>]>([
    ['la raíz es roja', hoja(1, true)],
    ['un lado tiene más negros', { ...hoja(2, false), izquierdo: hoja(1, false) }],
    ['el de la izquierda es mayor', { ...hoja(2, false), izquierdo: hoja(3, true) }],
    ['el de la derecha es menor', { ...hoja(2, false), derecho: hoja(1, true) }],
  ])('no las cumple si %s', (_, arbol) => {
    expect(cumpleSusReglas(arbol)).toBe(false);
  });
});
