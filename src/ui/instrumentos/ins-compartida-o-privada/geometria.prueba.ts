import { expect, test } from 'vitest';
import { hiloDe, llegadaDe, PROCESO, salidaDe } from './geometria.ts';

const PAGINAS = [0, 1, 2, 3];

test('cada hilo sale de la mitad de su proceso y llega a la página que lleva su número', () => {
  for (const pagina of PAGINAS) {
    expect(salidaDe('a', pagina)).toBeLessThan(PROCESO);
    expect(salidaDe('b', pagina)).toBeGreaterThan(1000 - PROCESO);
    for (const quien of ['a', 'b'] as const) {
      expect(Math.floor(llegadaDe(quien, pagina) / 250)).toBe(pagina);
    }
  }
});

test('en una página, el de A entra por la izquierda y el de B, por la derecha', () => {
  for (const pagina of PAGINAS) expect(llegadaDe('a', pagina)).toBeLessThan(llegadaDe('b', pagina));
});

test('los hilos de un mismo proceso no se cruzan', () => {
  for (const quien of ['a', 'b'] as const) {
    const [salidas, llegadas] = [salidaDe, llegadaDe].map((donde) => PAGINAS.map((una) => donde(quien, una)));
    expect(salidas).toEqual(salidas?.toSorted((uno, otro) => uno - otro));
    expect(llegadas).toEqual(llegadas?.toSorted((uno, otro) => uno - otro));
  }
});

test('se dibuja de arriba abajo', () => {
  expect(hiloDe('a', 0)).toBe('M60.6 0C60.6 45 83.3 55 83.3 100');
});
