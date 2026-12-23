/**
 * Cada fórmula del libro se puede tocar entera: todos sus símbolos, y su resultado, están escritos en ella. Si
 * faltara uno, el lector movería algo que no ve. La construcción también lo mira, pero tarda mucho más en decirlo.
 */
import { expect, it } from 'vitest';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { dibujarFormula } from '#ui/editorial/ecuacion/formula.ts';

const formulas = Object.values(
  import.meta.glob<Ecuacion>('../../contenido/ecuaciones/*.ts', { eager: true, import: 'default' }),
);

it('el libro tiene fórmulas', () => {
  expect(formulas.length).toBeGreaterThan(0);
});

it.each(formulas.map((formula) => [formula.id, formula] as const))(
  '%s lleva escritos todos sus símbolos y su resultado',
  (_, formula) => {
    expect(dibujarFormula(formula).faltan).toEqual([]);
  },
);
