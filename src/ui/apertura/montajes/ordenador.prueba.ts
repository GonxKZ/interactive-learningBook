import { expect, it } from 'vitest';
import { girar } from '#dominio/grabado/geometria.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { ordenador } from './ordenador.ts';

type EnLaMesa = Extract<Solido, { forma: 'caja' | 'cilindro' | 'vaso' }>;
type Punto = readonly [x: number, z: number];

/** Lo que se apoya en la mesa. La pantalla va encima de la caja, y el cable entra en ella. */
const COSAS = ['caja', 'teclado', 'raton', 'taza', 'cuaderno', 'lapiz'];

const seApoya = (solido: Solido): solido is EnLaMesa =>
  (solido.forma === 'caja' || solido.forma === 'cilindro' || solido.forma === 'vaso') &&
  COSAS.includes(solido.pieza ?? '');

/** El rectángulo que ocupa visto desde arriba. */
const planta = ({ en, mide, giro }: EnLaMesa): readonly Punto[] =>
  [0, 1].flatMap((y) =>
    [-0.5, 0.5].flatMap((x) =>
      [-0.5, 0.5].map((z): Punto => {
        const [dx, , dz] = girar([x * mide[0], y * mide[1], z * mide[2]], giro);
        return [en[0] + dx, en[2] + dz];
      }),
    ),
  );

const lados = ({ giro = [0, 0, 0] }: EnLaMesa): readonly Punto[] => {
  const vuelta = (giro[1] * Math.PI) / 180;
  return [
    [Math.cos(vuelta), -Math.sin(vuelta)],
    [Math.sin(vuelta), Math.cos(vuelta)],
  ];
};

/** Los centímetros que hay entre dos cosas. Negativo si una se mete en la otra. */
function hueco(una: EnLaMesa, otra: EnLaMesa): number {
  return Math.max(
    ...[...lados(una), ...lados(otra)].map(([ex, ez]) => {
      const [a, b] = [una, otra].map((cosa) => planta(cosa).map(([x, z]) => x * ex + z * ez));
      if (a === undefined || b === undefined) return 0;
      return Math.max(Math.min(...a) - Math.max(...b), Math.min(...b) - Math.max(...a));
    }),
  );
}

it('en la mesa ninguna cosa se mete en otra', () => {
  const cosas = ordenador({
    pantalla: [],
    teclas: new Map(),
    rendija: false,
    senal: null,
    tapa: 0,
  }).solidos.filter(seApoya);
  expect(new Set(cosas.map(({ pieza }) => pieza))).toEqual(new Set(COSAS));
  for (const [i, una] of cosas.entries())
    for (const otra of cosas.slice(i + 1))
      if (una.pieza !== otra.pieza) expect(hueco(una, otra), `${una.id} y ${otra.id}`).toBeGreaterThan(0.5);
});
