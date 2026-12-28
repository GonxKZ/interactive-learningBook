import { describe, expect, it } from 'vitest';
import { altura, alturaNegra, cumpleSusReglas, insertar, pisosComoMucho, quitar } from './arbol.ts';
import type { Arbol, Nodo, Retoque } from './arbol.ts';

/** `(1r 2n (3r 4n ·))`: izquierda, clave con su color y derecha. */
const dibujar = (arbol: Arbol<string>): string =>
  arbol === null
    ? '·'
    : arbol.izquierdo === null && arbol.derecho === null
      ? `${String(arbol.clave)}${arbol.rojo ? 'r' : 'n'}`
      : `(${dibujar(arbol.izquierdo)} ${String(arbol.clave)}${arbol.rojo ? 'r' : 'n'} ${dibujar(arbol.derecho)})`;
const plantar = (...claves: readonly number[]): Arbol<string> =>
  claves.reduce<Arbol<string>>(
    (arbol, clave) => insertar(arbol, clave, String(clave)).at(-1)?.arbol ?? null,
    null,
  );
const escribir = (retoques: readonly Retoque<string>[]): readonly string[] =>
  retoques.map(({ que, quien, arbol }) => `${que} ${quien}: ${dibujar(arbol)}`);

const hoja = (clave: number, rojo: boolean): Nodo<string> => ({
  clave,
  rojo,
  valor: String(clave),
  izquierdo: null,
  derecho: null,
});

describe('insertar', () => {
  it.each([
    ['uno solo es la raíz, y es negra', [5], '5n'],
    ['el segundo cuelga en rojo', [5, 3], '(3r 5n ·)'],
    ['izquierda y otra vez izquierda', [3, 2, 1], '(1r 2n 3r)'],
    ['izquierda y derecha', [3, 1, 2], '(1r 2n 3r)'],
    ['derecha e izquierda', [1, 3, 2], '(1r 2n 3r)'],
    ['derecha y otra vez derecha', [1, 2, 3], '(1r 2n 3r)'],
    ['cinco seguidos no hacen una lista', [1, 2, 3, 4, 5], '(1n 2n (3r 4n 5r))'],
  ])('%s', (_, claves, esperado) => {
    expect(dibujar(plantar(...claves))).toBe(esperado);
  });

  it('cuenta por dónde pasa: entra en rojo, y gira si hay dos rojos seguidos', () => {
    expect(escribir(insertar(plantar(1, 2), 3, '3'))).toEqual([
      'entra 3: (· 1n (· 2r 3r))',
      'gira 1: (1r 2n 3r)',
    ]);
    expect(escribir(insertar(plantar(1, 3), 2, '2'))).toEqual([
      'entra 2: (· 1n (2r 3r ·))',
      'gira 3: (· 1n (· 2r 3r))',
      'gira 1: (1r 2n 3r)',
    ]);
  });

  it('si el tío también es rojo no hace falta girar, basta con pintar', () => {
    expect(escribir(insertar(plantar(1, 2, 3), 4, '4'))).toEqual([
      'entra 4: (1r 2n (· 3r 4r))',
      'pinta 2: (1n 2n (· 3n 4r))',
    ]);
  });
});

describe('quitar', () => {
  it('una hoja roja no deja nada que arreglar', () => {
    expect(escribir(quitar(plantar(1, 2, 3), '1'))).toEqual(['sale 1: (· 2n 3r)']);
  });

  it('si tenía una hija, sube y se queda negra', () => {
    expect(escribir(quitar(plantar(1, 2, 3, 4), '3'))).toEqual(['sale 3: (1n 2n 4n)']);
  });

  it('si tenía dos, ocupa su sitio la siguiente en orden', () => {
    expect(escribir(quitar(plantar(1, 2, 3), '2'))).toEqual(['sale 2: (1r 3n ·)']);
    expect(escribir(quitar(plantar(1, 2, 3, 4), '2'))).toEqual(['sale 2: (1n 3n 4n)']);
  });

  it('si faltaba un negro, gira o pinta hasta que cuadre', () => {
    expect(escribir(quitar(plantar(1, 2, 3, 4), '1'))).toEqual([
      'sale 1: (· 2n (· 3n 4r))',
      'gira 2: (2n 3n 4n)',
    ]);
    expect(escribir(quitar(plantar(1, 2, 4, 3), '1'))).toEqual([
      'sale 1: (· 2n (3r 4n ·))',
      'gira 4: (· 2n (· 3n 4r))',
      'gira 2: (2n 3n 4n)',
    ]);
    expect(escribir(quitar(plantar(1, 2, 3, 4, 5, 6), '1'))).toEqual([
      'sale 1: (· 2n (3n 4r (· 5n 6r)))',
      'gira 2: ((· 2r 3n) 4n (· 5n 6r))',
      'pinta 3: ((· 2n 3r) 4n (· 5n 6r))',
    ]);
  });

  it('la última lo deja vacío, y la que no está no hace nada', () => {
    expect(quitar(plantar(5), '5')).toEqual([{ que: 'sale', quien: '5', arbol: null }]);
    expect(quitar(plantar(5), '6')).toEqual([]);
    expect(quitar(null, '6')).toEqual([]);
  });

  it('no toca el árbol del que parte', () => {
    const arbol = plantar(1, 2, 3, 4, 5, 6);
    const antes = dibujar(arbol);
    quitar(arbol, '1');
    insertar(arbol, 9, '9');
    expect(dibujar(arbol)).toBe(antes);
  });
});

describe('la altura', () => {
  it('cuenta los negros de cualquier camino', () => {
    expect(alturaNegra(null)).toBe(0);
    expect(alturaNegra(plantar(1, 2, 3, 4))).toBe(2);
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

  it('dice cuántos pisos puede llegar a tener', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map(pisosComoMucho)).toEqual([0, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(altura(plantar(1, 2, 3, 4, 5, 6))).toBe(4);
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
