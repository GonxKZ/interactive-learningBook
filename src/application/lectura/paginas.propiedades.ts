import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { caer, moverse, pliegoDe, pliegoFinal, reposa } from './paginas.ts';
import type { Hojas } from './paginas.ts';

const libros = fc
  .record({ total: fc.integer({ min: 1, max: 500 }), hojas: fc.constantFrom<Hojas>(1, 2) })
  .chain(({ total, hojas }) =>
    fc.integer({ min: 1, max: total }).map((pagina) => ({ total, hojas, pagina: pliegoDe(pagina, hojas) })),
  );

test.prop([libros])('pasando hacia delante se ven todas las páginas una sola vez', ({ total, hojas }) => {
  const vistas: number[] = [];
  for (let pagina = 1; ;) {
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

const real = (min: number, max: number) => fc.double({ min, max, noNaN: true });
const caidas = fc.record({ avance: real(0, 1), velocidad: real(-6, 6) });
const metas = fc.constantFrom<0 | 1>(0, 1);

test.prop([caidas, metas, real(0, 1), real(0, 1)])(
  'la hoja va por el mismo sitio se pinte a las veces que se pinte',
  (salida, meta, uno, otro) => {
    const deUnaVez = caer(salida, meta, uno + otro);
    const enDos = caer(caer(salida, meta, uno), meta, otro);
    expect(enDos.avance).toBeCloseTo(deUnaVez.avance, 9);
    expect(enDos.velocidad).toBeCloseTo(deUnaVez.velocidad, 9);
  },
);

test.prop([caidas, metas])('siempre acaba quieta en su sitio en menos de dos segundos', (salida, meta) => {
  expect(reposa(caer(salida, meta, 2), meta)).toBe(true);
});

test.prop([real(0, 1), metas, real(0, 2)])(
  'soltada sin empujarla, ni rebota ni se pasa',
  (avance, meta, t) => {
    const { avance: ahora } = caer({ avance, velocidad: 0 }, meta, t);
    expect(ahora).toBeGreaterThanOrEqual(Math.min(avance, meta) - 1e-12);
    expect(ahora).toBeLessThanOrEqual(Math.max(avance, meta) + 1e-12);
  },
);
