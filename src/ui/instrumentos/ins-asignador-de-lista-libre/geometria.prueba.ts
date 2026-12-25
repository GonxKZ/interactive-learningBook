import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import { ANCHO, caboDe, cajaDe, HOJA, MARGEN, POR_RENGLON, trozosDe } from './geometria.ts';

test('un bloque que no cabe en su renglón sigue en el siguiente', () => {
  expect(trozosDe(1, 14)).toEqual([
    { fila: 0, desde: 1, palabras: 7 },
    { fila: 1, desde: 0, palabras: 7 },
  ]);
});

test('su caja es el trozo más largo, y el primero si hay dos iguales', () => {
  expect(cajaDe(trozosDe(1, 14))).toEqual({ fila: 0, desde: 1, palabras: 7 });
  expect(cajaDe(trozosDe(6, 5))).toEqual({ fila: 1, desde: 0, palabras: 3 });
  expect(cajaDe(trozosDe(6, 0)).palabras).toBe(0);
});

propiedad.prop([fc.integer({ min: 0, max: 200 }), fc.integer({ min: 1, max: 200 })])(
  'los trozos van seguidos, no pasan de su renglón y suman lo que mide',
  (empieza, palabras) => {
    const trozos = trozosDe(empieza, palabras);
    let aqui = empieza;
    for (const { fila, desde, palabras: suyas } of trozos) {
      expect(fila * POR_RENGLON + desde).toBe(aqui);
      expect(suyas).toBeGreaterThan(0);
      expect(desde + suyas).toBeLessThanOrEqual(POR_RENGLON);
      aqui += suyas;
    }
    expect(aqui).toBe(empieza + palabras);
  },
);

test('cada enlace de un hueco sale de su casilla, aunque caiga en el renglón de abajo', () => {
  expect(caboDe(8)).toEqual({ fila: 0, x: MARGEN + 1.5 });
  // El hueco del byte 120 tiene la etiqueta al final de un renglón y el enlace al principio del otro.
  expect(caboDe(120)).toEqual({ fila: 1, x: MARGEN + 7.5 });
  expect(caboDe(120, 1)).toEqual({ fila: 2, x: MARGEN + 0.5 });
});

test('el hilo sube y baja entre la última casilla y el borde', () => {
  for (const x of HOJA.orillas.derecha) {
    expect(x).toBeGreaterThan(MARGEN + POR_RENGLON);
    expect(x).toBeLessThan(ANCHO);
  }
});
