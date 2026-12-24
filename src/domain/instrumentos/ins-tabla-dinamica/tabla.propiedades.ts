import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Orden } from './orden.ts';
import { turnosDe } from './orden.ts';
import type { Problema } from './problemas.ts';
import { caminoDe, tablaDe } from './problemas.ts';

const palabra = fc.string({ unit: fc.constantFrom('a', 'b', 'c'), maxLength: 6 });
const edicion = fc.record({ tipo: fc.constant('edicion' as const), de: palabra, a: palabra });
const mochila = fc.record({
  tipo: fc.constant('mochila' as const),
  cabe: fc.integer({ min: 1, max: 12 }),
  cosas: fc.array(fc.record({ pesa: fc.integer({ min: 1, max: 9 }), vale: fc.integer({ min: 1, max: 9 }) }), {
    maxLength: 5,
  }),
});
const creciente = fc.record({
  tipo: fc.constant('creciente' as const),
  numeros: fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 1, maxLength: 9 }),
});
const problema: fc.Arbitrary<Problema> = fc.oneof(edicion, mochila, creciente);
const orden = fc.constantFrom<Orden>('filas', 'a-la-vez', 'libreta');

const respuestaDe = (cual: Problema): number => {
  const { casillas, respuesta } = tablaDe(cual);
  return casillas[respuesta]?.valor ?? Number.NaN;
};

/** Sin tabla, con la función que se llama a sí misma. */
function distancia(de: string, a: string): number {
  if (de === '' || a === '') return de.length + a.length;
  const [sinUna, sinOtra] = [de.slice(0, -1), a.slice(0, -1)];
  return Math.min(
    distancia(sinUna, sinOtra) + (de.at(-1) === a.at(-1) ? 0 : 1),
    distancia(sinUna, a) + 1,
    distancia(de, sinOtra) + 1,
  );
}

/** Todos los grupos que se pueden hacer con una lista. */
const grupos = <Cosa>(cosas: readonly Cosa[]): readonly (readonly Cosa[])[] =>
  cosas.reduce<readonly (readonly Cosa[])[]>(
    (hechos, cosa) => [...hechos, ...hechos.map((grupo) => [...grupo, cosa])],
    [[]],
  );

describe('lo que sale de la tabla', () => {
  it.prop([edicion], { numRuns: 60 })('es la distancia que da la función sin tabla', (cual) => {
    expect(respuestaDe(cual)).toBe(distancia(cual.de, cual.a));
  });
  it.prop([mochila])('es lo que más vale de todos los grupos que caben', (cual) => {
    const caben = grupos(cual.cosas).filter(
      (grupo) => grupo.reduce((peso, { pesa }) => peso + pesa, 0) <= cual.cabe,
    );
    expect(respuestaDe(cual)).toBe(
      Math.max(...caben.map((grupo) => grupo.reduce((total, { vale }) => total + vale, 0))),
    );
  });
  it.prop([creciente])('es la más larga de todas las filas crecientes', (cual) => {
    const suben = grupos(cual.numeros).filter((grupo) =>
      grupo.every((numero, lugar) => lugar === 0 || numero > (grupo[lugar - 1] ?? numero)),
    );
    expect(respuestaDe(cual)).toBe(Math.max(...suben.map(({ length }) => length)));
  });
  it.prop([problema])('se puede deshacer hasta una casilla que no viene de ninguna', (cual) => {
    const tabla = tablaDe(cual);
    const [primera] = caminoDe(tabla);
    expect(tabla.casillas[primera ?? -1]?.gana).toBeNull();
  });
});

describe('los órdenes', () => {
  it.prop([problema, orden])('no calculan ninguna dos veces ni antes de tiempo', (cual, elegido) => {
    const tabla = tablaDe(cual);
    const turnos = turnosDe(tabla, elegido);
    const escritas = new Set(tabla.casillas.flatMap(({ dada }, lugar) => (dada ? [lugar] : [])));
    for (const turno of turnos) {
      for (const lugar of turno) {
        expect(escritas.has(lugar)).toBe(false);
        for (const { desde } of tabla.casillas[lugar]?.llegadas ?? []) expect(escritas.has(desde)).toBe(true);
      }
      for (const lugar of turno) escritas.add(lugar);
    }
    for (const final of tabla.finales) expect(escritas.has(final)).toBe(true);
  });
  it.prop([edicion])('a la vez, entre palabras, van por diagonales', (cual) => {
    const { casillas } = tablaDe(cual);
    for (const turno of turnosDe(tablaDe(cual), 'a-la-vez')) {
      const diagonales = turno.map((lugar) => (casillas[lugar]?.fila ?? 0) + (casillas[lugar]?.columna ?? 0));
      expect(new Set(diagonales).size).toBe(1);
    }
  });
});
