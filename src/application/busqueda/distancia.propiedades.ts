import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { distanciaAlPrincipio, distanciaHasta } from './distancia.ts';

/** Pocas letras distintas: así las palabras se parecen a menudo y salen trasposiciones de verdad. */
const palabra = fc
  .array(fc.constantFrom('a', 'b', 'c', 'd'), { maxLength: 9 })
  .map((letras) => letras.join(''));
const tope = fc.integer({ min: 0, max: 4 });

/** Distancia con trasposiciones contiguas, calculada entera y sin atajos: la referencia. */
function referencia(a: string, b: string): number {
  const tabla = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  const celda = (i: number, j: number): number => tabla[i]?.[j] ?? Number.POSITIVE_INFINITY;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      let mejor = Math.min(celda(i - 1, j) + 1, celda(i, j - 1) + 1, celda(i - 1, j - 1) + coste);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        mejor = Math.min(mejor, celda(i - 2, j - 2) + 1);
      }
      const fila = tabla[i];
      if (fila !== undefined) fila[j] = mejor;
    }
  }
  return celda(a.length, b.length);
}

describe('leyes de la distancia', () => {
  test.prop([palabra, palabra, tope])('coincide con la referencia hasta el tope', (a, b, hasta) => {
    expect(distanciaHasta(a, b, hasta)).toBe(Math.min(referencia(a, b), hasta + 1));
  });

  test.prop([palabra, palabra, tope])('es simétrica', (a, b, hasta) => {
    expect(distanciaHasta(a, b, hasta)).toBe(distanciaHasta(b, a, hasta));
  });

  test.prop([palabra, palabra, tope])(
    'al principio vale lo que el mejor principio de la palabra, según la referencia',
    (a, b, hasta) => {
      const principios = Array.from({ length: b.length + 1 }, (_, largo) => referencia(a, b.slice(0, largo)));
      expect(distanciaAlPrincipio(a, b, hasta)).toBe(Math.min(...principios, hasta + 1));
    },
  );

  test.prop([palabra, palabra])('lo escrito empieza la palabra si y solo si está a cero', (a, b) => {
    expect(distanciaAlPrincipio(a, b, 2) === 0).toBe(b.startsWith(a));
  });
});
