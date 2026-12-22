/** Programas al azar que se pueden poner en la mesa, para las propiedades. */
import { fc } from '@fast-check/vitest';
import type { Producto } from '../programa.ts';
import { ORDENES } from '../programa.ts';

const divisores = (lado: number): readonly number[] =>
  Array.from({ length: lado }, (_, n) => n + 1).filter((uno) => lado % uno === 0);

/** Un producto con las teselas que caben en él, con uno o dos tamaños. */
export const productos: fc.Arbitrary<Producto> = fc
  .record({
    lado: fc.constantFrom(4, 6, 8, 12),
    orden: fc.constantFrom(...ORDENES),
    cual: fc.nat(),
    otra: fc.option(fc.nat(), { nil: undefined }),
  })
  .map(({ lado, orden, cual, otra }) => {
    const teselas = divisores(lado);
    const tesela = teselas[cual % teselas.length] ?? 1;
    const mayores = teselas.filter((una) => una > tesela && una < lado && una % tesela === 0);
    const grande = otra === undefined ? 0 : (mayores[otra % Math.max(1, mayores.length)] ?? 0);
    return { que: 'producto', lado, orden, tesela, grande };
  });
