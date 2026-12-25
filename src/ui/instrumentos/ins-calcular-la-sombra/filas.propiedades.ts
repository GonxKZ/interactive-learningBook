import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  GRANO,
  TAMANOS_DE_ACCESO,
  distanciaEntreBloques,
  esNegativo,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import { FILAS_COMO_MUCHO, casillasDe, loQueSeVe, primeroQueToca, ultimoQueToca } from './filas.ts';

/** Todo lo que se puede montar con los ajustes de la escena libre. */
const casos: fc.Arbitrary<readonly [Montaje, Acceso]> = fc
  .record({
    bytes: fc.integer({ min: 1, max: 128 }),
    bloques: fc.constantFrom(2, 3),
    vida: fc.constantFrom('vivo', 'en-cuarentena', 'entregado-a-otro'),
  })
  .chain((montaje) =>
    fc.tuple(
      fc.constant(montaje),
      fc.record({
        desde: fc.integer({
          min: -16,
          max: Math.min(400, montaje.bloques * distanciaEntreBloques(montaje.bytes) - GRANO),
        }),
        tamano: fc.constantFrom(...TAMANOS_DE_ACCESO),
      }),
    ),
  );

describe('lo que se ve de la memoria', () => {
  test.prop([casos])('cabe siempre, y va en orden sin callarse lo que se salta', ([montaje, acceso]) => {
    const { tramos } = loQueSeVe(montaje, acceso);
    const filas = tramos.flatMap(({ filas: suyas }) => suyas);
    expect(filas.length).toBeLessThanOrEqual(FILAS_COMO_MUCHO);
    for (const { granos, plegada } of filas) expect(granos.length > 1).toBe(plegada);
    const primeros = tramos.map(({ filas: suyas }) => suyas[0]?.granos[0] ?? 0);
    const ultimos = tramos.map(({ filas: suyas }) => suyas.at(-1)?.granos.at(-1) ?? 0);
    tramos.slice(1).forEach(({ salta }, i) => {
      const separa = (primeros[i + 1] ?? 0) - (ultimos[i] ?? 0);
      expect(separa).toBeGreaterThanOrEqual(1);
      expect(separa > 1).toBe(salta);
    });
  });

  test.prop([casos])('los grupos que toca el acceso se ven byte a byte', ([montaje, acceso]) => {
    const sueltos = loQueSeVe(montaje, acceso).tramos.flatMap(({ filas }) =>
      filas.flatMap(({ granos, plegada }) => (plegada ? [] : granos)),
    );
    expect(sueltos).toEqual(expect.arrayContaining([primeroQueToca(acceso), ultimoQueToca(acceso)]));
  });

  test.prop([casos])(
    'las casillas de cada grupo cuentan lo mismo que su byte de sombra',
    ([montaje, acceso]) => {
      for (const { filas } of loQueSeVe(montaje, acceso).tramos) {
        for (const grano of filas.flatMap(({ granos }) => granos)) {
          const suyas = casillasDe({ ...montaje, vida: 'vivo' }, acceso, grano).map(
            ({ bloque }) => bloque !== null,
          );
          const valor = valorDeSombra({ ...montaje, vida: 'vivo' }, grano * GRANO);
          const cuantas = esNegativo(valor) ? 0 : valor === 0 ? GRANO : valor;
          expect(suyas).toEqual(Array.from({ length: GRANO }, (_, i) => i < cuantas));
        }
      }
    },
  );
});
