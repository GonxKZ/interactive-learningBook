/** La cuadrícula encuentra lo mismo que mirando todas las cosas una a una. */
import fc from 'fast-check';
import { expect, it } from 'vitest';
import { Cuadricula } from './cuadricula.ts';
import type { Caja } from './cuadricula.ts';

interface Cosa {
  readonly caja: Caja;
}

const PAPEL = { ancho: 200, alto: 130 };
const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
/** También las hay que se salen del papel por los cuatro lados. */
const cosa: fc.Arbitrary<Cosa> = fc
  .tuple(entre(-80, 260), entre(-80, 200), entre(0.1, 120), entre(0.1, 120))
  .map(([x, y, ancho, alto]) => ({ caja: [x, y, x + ancho, y + alto] }));

const sePisan = ({ caja: a }: Cosa, { caja: b }: Cosa): boolean =>
  Math.min(a[2], b[2]) > Math.max(a[0], b[0]) && Math.min(a[3], b[3]) > Math.max(a[1], b[1]);

it('da las que se pisan con una, por orden de llegada y desde el número que se le pide', () => {
  fc.assert(
    fc.property(
      fc.array(fc.record({ una: cosa, seQuita: fc.boolean() }), { maxLength: 40 }),
      cosa,
      fc.nat(40),
      (puestas, uno, desde) => {
        const cuadricula = new Cuadricula<Cosa>(PAPEL);
        for (const { una } of puestas) cuadricula.poner(una);
        for (const { una, seQuita } of puestas) if (seQuita) cuadricula.quitar(una);
        expect(cuadricula.cuantos).toBe(puestas.length);
        const quedan = puestas.flatMap(({ una, seQuita }, numero) =>
          !seQuita && sePisan(uno, una) ? [[numero, una] as const] : [],
        );
        expect(cuadricula.cercaDe(uno)).toEqual(quedan);
        expect(cuadricula.cercaDe(uno, desde)).toEqual(quedan.filter(([numero]) => numero >= desde));
      },
    ),
  );
});

it('dos que solo se tocan por el borde no se pisan', () => {
  const cuadricula = new Cuadricula<Cosa>(PAPEL);
  cuadricula.poner({ caja: [10, 10, 20, 20] });
  expect(cuadricula.cercaDe({ caja: [20, 10, 30, 20] })).toEqual([]);
  expect(cuadricula.cercaDe({ caja: [10, 20, 20, 30] })).toEqual([]);
  expect(cuadricula.cercaDe({ caja: [19, 19, 30, 30] })).toHaveLength(1);
});
