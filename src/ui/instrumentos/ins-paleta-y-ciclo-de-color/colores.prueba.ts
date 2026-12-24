import { describe, expect, it } from 'vitest';
import { CASILLAS } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/paisaje.ts';
import { pinturaDe } from './colores.ts';

const TODOS = Array.from({ length: CASILLAS }, (_, tono) =>
  [0, 1, 2, 3].map((rojo) => ({ tono, rojo })),
).flat();

describe('los colores de la tabla', () => {
  it('son distintos sin rojo, y con todo el rojo también', () => {
    for (const rojo of [0, 3]) {
      const fondos = Array.from({ length: CASILLAS }, (_, tono) => pinturaDe({ tono, rojo }).fondo);
      expect(new Set(fondos).size).toBe(CASILLAS);
    }
  });

  it('el número se lee encima de todos', () => {
    for (const color of TODOS) {
      const { fondo, letra } = pinturaDe(color);
      const claridad = Number(/oklab\(([\d.]+)/u.exec(fondo)?.[1]);
      // En los grises la luminancia es el cubo de la claridad, y en estos tonos se le parece mucho.
      const luz = claridad ** 3;
      expect(letra === 'black' ? (luz + 0.05) / 0.05 : 1.05 / (luz + 0.05)).toBeGreaterThanOrEqual(4.4);
    }
  });

  it('el tinte va hacia el rojo sin saltarse ningún nivel', () => {
    const rojos = [0, 1, 2, 3].map((rojo) =>
      Number(/oklab\([\d.]+ (-?[\d.]+)/u.exec(pinturaDe({ tono: 0, rojo }).fondo)?.[1]),
    );
    expect(rojos).toEqual(rojos.toSorted((a, b) => a - b));
  });
});
