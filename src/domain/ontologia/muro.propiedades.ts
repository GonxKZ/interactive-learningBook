import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { levantarMuro, seCaen } from './muro.ts';
import type { Piedra } from './muro.ts';
import { crearRed } from './red.ts';

/** Palabras cualesquiera, cada una con otras que necesita. Puede haber parejas que se piden entre sí. */
const redes = fc
  .array(fc.uniqueArray(fc.nat({ max: 17 }), { maxLength: 3 }), { maxLength: 18 })
  .map((listas) =>
    crearRed(
      listas.map((necesita, i) => ({
        id: `p${i}`,
        nombre: `p${i}`,
        vecinos: necesita.map((otra) => ({
          termino: `p${otra}`,
          vinculo: 'presupone' as const,
          explicacion: 'Porque sí.',
        })),
      })),
    ),
  );
const obras = fc.record({
  anchos: fc.array(fc.integer({ min: 10, max: 60 }), { minLength: 18, maxLength: 18 }),
  total: fc.integer({ min: 40, max: 300 }),
  filas: fc.integer({ min: 1, max: 6 }),
  cimientos: fc.integer({ min: 1, max: 4 }),
});
const entre = (a: Piedra, b: Piedra): boolean => a.desde < b.hasta - 1e-6 && b.desde < a.hasta - 1e-6;

describe('un muro de palabras', () => {
  test.prop([redes, obras])(
    'al quitar una piedra se caen las del muro que no se entienden sin ella, y ninguna más',
    (red, { anchos, ...obra }) => {
      const muro = levantarMuro(red, { ...obra, ancho: (id) => anchos[Number(id.slice(1))] ?? 10 });
      const puestas = new Set(muro.map(({ id }) => id));
      expect(puestas.size).toBe(muro.length);
      for (const { id } of muro)
        expect(new Set(seCaen(muro, id))).toEqual(
          new Set(red.despues(id).filter((otra) => puestas.has(otra))),
        );
    },
  );

  test.prop([redes, obras])(
    'cada una cabe en la que tiene debajo, no pisa a otra y deja sitio para su nombre',
    (red, { anchos, ...obra }) => {
      const ancho = (id: string): number => anchos[Number(id.slice(1))] ?? 10;
      const muro = levantarMuro(red, { ...obra, ancho });
      const porId = new Map(muro.map((piedra) => [piedra.id, piedra]));
      for (const piedra of muro) {
        const apoyo = piedra.sobre === null ? undefined : porId.get(piedra.sobre);
        expect(piedra.fila).toBe(apoyo === undefined ? 0 : apoyo.fila + 1);
        expect(piedra.fila).toBeLessThan(obra.filas);
        expect(piedra.desde).toBeGreaterThanOrEqual((apoyo?.desde ?? 0) - 1e-6);
        expect(piedra.hasta).toBeLessThanOrEqual((apoyo?.hasta ?? obra.total) + 1e-6);
        expect(piedra.hasta - piedra.desde).toBeGreaterThanOrEqual(ancho(piedra.id) - 1e-6);
        expect(muro.filter((otra) => otra.fila === piedra.fila && entre(otra, piedra))).toEqual([piedra]);
      }
    },
  );
});
