import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { distanciaDelCorte } from './corte.ts';

const base = { grados: 90, pasaPor: [0, 0, 0], recorrido: 90, parte: 0.5 } as const;
const quita = fc.double({ min: 0, max: 1, noNaN: true });
const borde = fc.option(fc.double({ min: 0, max: 5000, noNaN: true }), { nil: undefined });
const con = (hasta: number | undefined) => (hasta === undefined ? base : { ...base, borde: hasta });

describe('por dónde va el corte', () => {
  it('pasa por el eje a la mitad y empieza en el borde de la pieza', () => {
    expect(distanciaDelCorte(con(1500), 0.5)).toBe(0);
    expect(distanciaDelCorte(con(1500), 0)).toBe(1500);
    expect(distanciaDelCorte(con(1500), 1)).toBe(-1500);
  });

  it('sin borde recorre lo mismo en cada tramo', () => {
    expect([0, 0.25, 0.5, 0.75, 1].map((q) => distanciaDelCorte(base, q))).toEqual([90, 45, 0, -45, -90]);
  });

  it('cerca del eje va despacio aunque el borde esté lejos', () => {
    expect(distanciaDelCorte(con(1500), 0.45)).toBeLessThan(12);
  });

  it('cuanto más quita, más adentro queda, y nunca pasa del borde', () => {
    fc.assert(
      fc.property(borde, quita, quita, (hasta, a, b) => {
        const [menos, mas] = [Math.min(a, b), Math.max(a, b)];
        expect(distanciaDelCorte(con(hasta), menos)).toBeGreaterThanOrEqual(
          distanciaDelCorte(con(hasta), mas),
        );
        expect(Math.abs(distanciaDelCorte(con(hasta), a))).toBeLessThanOrEqual(
          Math.max(90, hasta ?? 0) + 1e-9,
        );
      }),
    );
  });
});
