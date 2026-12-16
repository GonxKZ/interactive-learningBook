import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { definirTermino, LECTURAS_ENTRE_TERMINOS, VINCULOS_ENTRE_TERMINOS } from './termino.ts';
import type { Termino, TerminoVecino } from './termino.ts';
import { defectosDeTerminos, vecindario } from './vecindario.ts';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;

/** Una ontología pequeña: cada término declara, como mucho una vez, a cada uno de los demás. */
const ontologia: fc.Arbitrary<readonly Termino[]> = fc.subarray([...IDS], { minLength: 1 }).chain((ids) =>
  fc.tuple(
    ...ids.map((id) =>
      fc
        .subarray(ids.filter((otro) => otro !== id))
        .chain((otros) =>
          fc.tuple(
            ...otros.map((otro) =>
              fc
                .constantFrom(...VINCULOS_ENTRE_TERMINOS)
                .map((vinculo): TerminoVecino => ({ termino: otro, vinculo, explicacion: `${id}→${otro}` })),
            ),
          ),
        )
        .map((vecinos) =>
          definirTermino({
            id,
            nombre: id,
            ingles: id,
            variantes: [],
            necesidad: 'N.',
            definicion: 'D.',
            frontera: 'F.',
            falsosAmigos: [],
            lenguajes: null,
            vecinos,
            citas: [{ recurso: 'obra', lugar: '§1' }],
          }),
        ),
    ),
  ),
);

describe('el vecindario de la ontología', () => {
  test.prop([ontologia])('una ontología así no tiene defectos', (terminos) => {
    expect(defectosDeTerminos(terminos, (id) => id === 'obra')).toEqual([]);
  });

  test.prop([ontologia])('cada vínculo declarado se ve desde sus dos extremos', (terminos) => {
    for (const desde of terminos) {
      for (const { termino: hacia, vinculo } of desde.vecinos) {
        const { directa, inversa } = LECTURAS_ENTRE_TERMINOS[vinculo];
        expect(vecindario(desde.id, terminos)).toContainEqual(
          expect.objectContaining({ termino: hacia, vinculo, lectura: directa }),
        );
        expect(vecindario(hacia, terminos)).toContainEqual(
          expect.objectContaining({ termino: desde.id, lectura: inversa }),
        );
      }
    }
  });

  test.prop([ontologia])(
    'nadie es vecino de sí mismo ni aparece dos veces con la misma lectura',
    (terminos) => {
      for (const { id } of terminos) {
        const vecinos = vecindario(id, terminos);
        expect(vecinos.map(({ termino }) => termino)).not.toContain(id);
        const claves = vecinos.map(({ termino, lectura }) => `${termino}|${lectura}`);
        expect(new Set(claves).size).toBe(claves.length);
      }
    },
  );

  test.prop([ontologia])('no aparece nadie que no esté unido de verdad al término', (terminos) => {
    for (const { id } of terminos) {
      for (const { termino: otro } of vecindario(id, terminos)) {
        const unidos = terminos.some(
          (t) =>
            (t.id === id && t.vecinos.some((v) => v.termino === otro)) ||
            (t.id === otro && t.vecinos.some((v) => v.termino === id)),
        );
        expect(unidos).toBe(true);
      }
    }
  });
});
