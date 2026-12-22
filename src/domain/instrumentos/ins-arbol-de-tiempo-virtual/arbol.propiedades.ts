import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { alturaNegra, enOrden, insertar } from './arbol.ts';
import type { Arbol } from './arbol.ts';

const claves = fc.array(fc.integer({ min: 0, max: 50 }), { maxLength: 60 });
const plantar = (lista: readonly number[]): Arbol<number> =>
  lista.reduce<Arbol<number>>((arbol, clave, lugar) => insertar(arbol, clave, lugar), null);
const altura = (arbol: Arbol<number>): number =>
  arbol === null ? 0 : 1 + Math.max(altura(arbol.izquierdo), altura(arbol.derecho));

describe('un árbol rojinegro', () => {
  test.prop([claves])('guarda todo lo que se mete, por orden', (lista) => {
    const dentro = enOrden(plantar(lista));
    expect(dentro.map(({ clave }) => clave)).toEqual([...lista].sort((a, b) => a - b));
  });

  test.prop([claves])('con la misma clave respeta el orden de llegada', (lista) => {
    const dentro = enOrden(plantar(lista));
    dentro.forEach(({ clave, valor }, lugar) => {
      const siguiente = dentro[lugar + 1];
      if (siguiente?.clave === clave) expect(valor).toBeLessThan(siguiente.valor);
    });
  });

  test.prop([claves])('cumple sus reglas después de cada inserción', (lista) => {
    let arbol: Arbol<number> = null;
    for (const clave of lista) {
      arbol = insertar(arbol, clave, 0);
      expect(arbol.rojo).toBe(false);
      expect(alturaNegra(arbol)).not.toBeNull();
    }
  });

  test.prop([claves])('no pasa del doble de lo que mediría si estuviera lleno', (lista) => {
    expect(altura(plantar(lista))).toBeLessThanOrEqual(2 * Math.log2(lista.length + 1));
  });
});
