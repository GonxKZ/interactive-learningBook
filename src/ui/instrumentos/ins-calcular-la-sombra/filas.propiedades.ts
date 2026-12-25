import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  GRANO,
  TAMANOS_DE_ACCESO,
  esNegativo,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Acceso, Montaje } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import {
  DESDE_COMO_MUCHO,
  bloquesPara,
  casillasDe,
  filasDe,
  loQueSeVe,
  primeroQueToca,
  sinPlegar,
  sitioPara,
  ultimoQueToca,
} from './filas.ts';

/** Todo lo que se puede montar con los ajustes de la escena libre. */
const casos: fc.Arbitrary<readonly [Montaje, Acceso]> = fc
  .record({
    bytes: fc.integer({ min: 1, max: 128 }),
    vida: fc.constantFrom('vivo', 'en-cuarentena', 'entregado-a-otro'),
    desde: fc.integer({ min: -16, max: DESDE_COMO_MUCHO }),
    tamano: fc.constantFrom(...TAMANOS_DE_ACCESO),
  })
  .map(({ bytes, vida, desde, tamano }) => [
    { bytes, vida, bloques: bloquesPara(bytes, desde) },
    { desde, tamano },
  ]);

describe('lo que se ve de la memoria', () => {
  test.prop([casos])('son siempre las mismas filas, y caben', ([montaje, acceso]) => {
    const visto = loQueSeVe(montaje, acceso);
    const { filas, sueltas, saltos } = sitioPara(montaje);
    expect(filasDe(visto).length).toBe(filas);
    expect(sinPlegar(visto)).toBeLessThanOrEqual(sueltas);
    expect(visto.tramos.filter(({ salta }) => salta).length + Number(visto.sigue)).toBeLessThanOrEqual(
      saltos,
    );
    for (const { granos, plegada } of filasDe(visto)) expect(plegada || granos.length === 1).toBe(true);
  });

  test.prop([casos])('va en orden, sin callarse lo que se salta', ([montaje, acceso]) => {
    const { tramos } = loQueSeVe(montaje, acceso);
    const primeros = tramos.map(({ filas: suyas }) => suyas[0]?.granos[0] ?? 0);
    const ultimos = tramos.map(({ filas: suyas }) => suyas.at(-1)?.granos.at(-1) ?? 0);
    tramos.slice(1).forEach(({ salta }, i) => {
      const separa = (primeros[i + 1] ?? 0) - (ultimos[i] ?? 0);
      expect(separa).toBeGreaterThanOrEqual(1);
      expect(separa > 1).toBe(salta);
    });
  });

  test.prop([casos])('los grupos que toca el acceso se ven byte a byte', ([montaje, acceso]) => {
    const sueltos = filasDe(loQueSeVe(montaje, acceso)).flatMap(({ granos, plegada }) =>
      plegada ? [] : granos,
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
