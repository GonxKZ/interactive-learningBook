import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { centro, contiene } from './geometria.ts';
import type { Caja } from './geometria.ts';
import { vecinaEn } from './navegacion.ts';
import type { Rumbo } from './navegacion.ts';

const caja = fc.record({
  x: fc.integer({ min: 0, max: 400 }),
  y: fc.integer({ min: 0, max: 300 }),
  ancho: fc.integer({ min: 1, max: 80 }),
  alto: fc.integer({ min: 1, max: 60 }),
});
const candidatas = fc
  .array(caja, { minLength: 1, maxLength: 20 })
  .map((cajas) => cajas.map((c, i) => ({ id: `c${i}`, caja: c })));
const rumbo = fc.constantFrom<Rumbo>('arriba', 'abajo', 'izquierda', 'derecha');

const avance = (rumbo: Rumbo, desde: Caja, hasta: Caja): number => {
  const [a, b] = [centro(desde), centro(hasta)];
  if (rumbo === 'derecha') return b.x - a.x;
  if (rumbo === 'izquierda') return a.x - b.x;
  if (rumbo === 'abajo') return b.y - a.y;
  return a.y - b.y;
};

describe('leyes de la navegación', () => {
  test.prop([rumbo, caja, candidatas])('siempre avanza en la dirección pedida', (r, desde, lista) => {
    const elegida = lista.find(({ id }) => id === vecinaEn(r, desde, lista));
    if (elegida !== undefined) expect(avance(r, desde, elegida.caja)).toBeGreaterThan(0);
  });

  test.prop([rumbo, caja, candidatas])('solo se queda sin vecina si ninguna sirve', (r, desde, lista) => {
    const sirven = lista.filter(
      ({ caja: otra }) => avance(r, desde, otra) > 0 && !contiene(otra, desde) && !contiene(desde, otra),
    );
    expect(vecinaEn(r, desde, lista) === null).toBe(sirven.length === 0);
  });

  test.prop([rumbo, candidatas])('pulsar la misma flecha una y otra vez acaba en un borde', (r, lista) => {
    let actual = lista[0];
    for (let pasos = 0; actual !== undefined; pasos += 1) {
      expect(pasos).toBeLessThanOrEqual(lista.length);
      const desde: Caja = actual.caja;
      const siguiente = vecinaEn(r, desde, lista);
      actual = lista.find(({ id }) => id === siguiente);
    }
  });
});
