import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { pieza } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Pieza } from './anatomia.ts';
import { defectosDeUniones, ordenDeDespiece } from './desmontar.ts';

/** Hermanas en las que cada una va cogida, si acaso, a una de las anteriores: nunca hay círculos. */
const montones = fc
  .array(fc.option(fc.nat(30), { nil: null }), { minLength: 1, maxLength: 30 })
  .map((sujetas) =>
    sujetas.map((otra, i): Pieza =>
      otra === null || i === 0
        ? pieza(`p${String(i)}`)
        : pieza(`p${String(i)}`, null, {
            union: { a: `p${String(otra % i)}`, con: 'apoyo', explicacion: 'Se apoya.' },
          }),
    ),
  )
  .chain((piezas) => fc.shuffledSubarray(piezas, { minLength: piezas.length }));

test.prop([montones])('salen todas, una sola vez, y nadie antes de lo que se apoya en ella', (piezas) => {
  const anatomia = { piezas, relaciones: [], recorridos: [] };
  expect(defectosDeUniones(anatomia)).toEqual([]);
  const orden = ordenDeDespiece(indexarAnatomia(anatomia), null);
  expect([...orden].sort()).toEqual(piezas.map(({ id }) => id).sort());
  for (const { id, union } of piezas) {
    if (union !== undefined) expect(orden.indexOf(id)).toBeLessThan(orden.indexOf(union.a));
  }
});
