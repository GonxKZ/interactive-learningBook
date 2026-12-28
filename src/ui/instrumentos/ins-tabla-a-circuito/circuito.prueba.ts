import { describe, expect, it } from 'vitest';
import { RENGLON, trazar } from './circuito.ts';

describe('el circuito de unos productos', () => {
  it('pone una Y a la altura de cada producto y una O en medio', () => {
    const { puertas, alto } = trazar(['-11', '1-1', '11-']);
    expect(puertas.map(({ clase, y }) => [clase, y / RENGLON])).toEqual([
      ['y', 0.5],
      ['y', 1.5],
      ['y', 2.5],
      ['o', 1.5],
    ]);
    expect(alto).toBe(3 * RENGLON);
  });

  it('un producto de una sola entrada va derecho a la O', () => {
    expect(trazar(['1--', '-11']).puertas.map(({ clase }) => clase)).toEqual(['y', 'o']);
  });

  it('con un solo producto no hay nada que juntar', () => {
    const { puertas, hilos } = trazar(['11-']);
    expect(puertas.map(({ clase }) => clase)).toEqual(['y']);
    expect(hilos).toHaveLength(2);
  });

  it('sin productos no hay hilos, y el dibujo guarda su sitio', () => {
    expect(trazar([])).toMatchObject({ hilos: [], puertas: [], alto: 2 * RENGLON });
  });

  it.each([2, 3, 4, 5, 8])('con %i productos, ningún hilo cruza a otro', (cuantos) => {
    const productos = Array.from({ length: cuantos }, (_, i) => i.toString(2).padStart(4, '0'));
    const doblan = trazar(productos).hilos.flatMap((hilo) => {
      const [, desde = '', y = '', x = '', entra = ''] = /^M(\S+) (\S+)H(\S+)V(\S+)H/u.exec(hilo) ?? [];
      return entra === '' ? [] : [{ desde: Number(desde), y: Number(y), x: Number(x), entra: Number(entra) }];
    });
    expect(doblan).toHaveLength(cuantos);
    for (const uno of doblan) {
      const [arriba, abajo] = [Math.min(uno.y, uno.entra), Math.max(uno.y, uno.entra)];
      const cruzados = doblan.filter(
        (otro) => otro !== uno && otro.y > arriba && otro.y < abajo && uno.x > otro.desde && uno.x < otro.x,
      );
      expect(cruzados).toEqual([]);
    }
  });
});
