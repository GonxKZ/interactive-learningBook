import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from '#dominio/circuitos/biblioteca.ts';
import type { Cajon, Tablero } from '#dominio/circuitos/red.ts';
import { escenarios } from '#dominio/instrumentos/ins-mesa-de-puertas/escenas.ts';
import { componer, renglonesDe, sinPisarse, trazo } from './geometria.ts';
import type { Plano } from './geometria.ts';

const CAJON: Cajon = BIBLIOTECA;
const mesas = new Map<string, Tablero>(
  escenarios.flatMap(({ id, configuracion, comparar }) => [
    [id, configuracion.tablero] as const,
    ...(comparar === undefined ? [] : [[`${id} (la otra)`, comparar.configuracion.tablero] as const]),
  ]),
);
const cajas = Object.entries(CAJON).filter(([, { tablero }]) => tablero.piezas.length <= 6);
const casos: readonly (readonly [string, Plano])[] = [
  ...[...mesas]
    .filter(([, { piezas }]) => piezas.length > 0)
    .map(([id, tablero]) => [id, componer(tablero, CAJON, { bordes: 'mandos' })] as const),
  ...cajas.map(
    ([id, { tablero }]) => [`dentro de ${id}`, componer(tablero, CAJON, { bordes: 'puertos' })] as const,
  ),
  ...cajas.map(
    ([id, { tablero }]) =>
      [
        `${id} con palancas`,
        componer(tablero, CAJON, { bordes: 'puertos', palancas: tablero.entradas }),
      ] as const,
  ),
];

describe.each(casos)('%s', (_, plano) => {
  it('ningún cable va a la fuerza', () => {
    expect(plano.ramales.filter(({ aLaFuerza }) => aLaFuerza)).toEqual([]);
  });

  it('todo queda dentro del tablero', () => {
    const { ancho, alto } = plano;
    for (const {
      centro: [x, y],
      medio: [medioAncho, medioAlto],
    } of plano.piezas) {
      expect(x - medioAncho).toBeGreaterThanOrEqual(0);
      expect(x + medioAncho).toBeLessThanOrEqual(ancho);
      expect(y - medioAlto).toBeGreaterThan(plano.carriles.arriba);
      expect(y + medioAlto).toBeLessThan(plano.carriles.abajo);
    }
    for (const {
      en: [x, y],
    } of [...plano.entradas, ...plano.salidas]) {
      expect(x > 0 && x < ancho && y > 0 && y < alto).toBe(true);
    }
  });

  it('ninguna pieza pisa a otra', () => {
    plano.piezas.forEach((una, lugar) => {
      for (const otra of plano.piezas.slice(lugar + 1)) {
        const [x, y] = [Math.abs(una.centro[0] - otra.centro[0]), Math.abs(una.centro[1] - otra.centro[1])];
        const separadas = x > una.medio[0] + otra.medio[0] || y > una.medio[1] + otra.medio[1];
        expect(separadas, `${una.puesta.id} y ${otra.puesta.id}`).toBe(true);
      }
    });
  });
});

it('al montar algo a la vista, un cable nuevo no mueve los que estaban', () => {
  const { tablero } = BIBLIOTECA.nand;
  const [antes, despues] = [tablero.cables.slice(0, 5), tablero.cables].map((cables) =>
    componer({ ...tablero, cables }, CAJON, { bordes: 'mandos', enOrden: true }),
  );
  expect(antes?.ramales.map(({ id }) => id)).toEqual(despues?.ramales.slice(0, 5).map(({ id }) => id));
});

describe('sinPisarse', () => {
  it('baja lo justo y no cambia el orden', () => {
    expect(sinPisarse([5, 5, 4], 7, 0, 40)).toEqual([11, 18, 4]);
  });

  it('si se sale por abajo, sube a todos', () => {
    expect(sinPisarse([19, 20], 7, 3, 21)).toEqual([14, 21]);
  });
});

describe('renglonesDe', () => {
  it('junta las palabras que caben', () => {
    expect(renglonesDe('NO con resistencia')).toEqual(['NO con', 'resistencia']);
    expect(renglonesDe('Mi NAND')).toEqual(['Mi NAND']);
  });
});

it('un trazo redondea las esquinas y deja rectas las rectas', () => {
  expect(
    trazo([
      [0, 0],
      [1, 0],
      [2, 0],
    ]),
  ).toBe('M0 0L16 0');
  expect(
    trazo([
      [0, 0],
      [2, 0],
      [2, 2],
    ]),
  ).toBe('M0 0L10 0Q16 0 16 6L16 16');
});
