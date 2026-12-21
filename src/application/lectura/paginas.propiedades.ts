import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { moverse, pliegoDe, pliegoFinal } from './paginas.ts';
import type { Hojas } from './paginas.ts';

const libros = fc
  .record({ total: fc.integer({ min: 1, max: 500 }), hojas: fc.constantFrom<Hojas>(1, 2) })
  .chain(({ total, hojas }) =>
    fc.integer({ min: 1, max: total }).map((pagina) => ({ total, hojas, pagina: pliegoDe(pagina, hojas) })),
  );

test.prop([libros])('pasando hacia delante se ven todas las páginas una sola vez', ({ total, hojas }) => {
  const vistas: number[] = [];
  for (let pagina = 1; ; ) {
    for (let i = 0; i < hojas && pagina + i <= total; i += 1) vistas.push(pagina + i);
    const siguiente = moverse('siguiente', { pagina, total, hojas });
    if (typeof siguiente === 'string') break;
    pagina = siguiente;
  }
  expect(vistas).toEqual(Array.from({ length: total }, (_, i) => i + 1));
});

test.prop([libros])('volver deshace pasar', (lugar) => {
  const siguiente = moverse('siguiente', lugar);
  fc.pre(typeof siguiente === 'number');
  expect(moverse('anterior', { ...lugar, pagina: siguiente })).toBe(lugar.pagina);
});

test.prop([libros])('el pliego de cualquier página la contiene', ({ pagina, total, hojas }) => {
  const final = pliegoFinal(total, hojas);
  expect(final).toBeLessThanOrEqual(total);
  expect(total - final).toBeLessThan(hojas);
  expect(pliegoDe(pagina, hojas)).toBe(pagina);
});
