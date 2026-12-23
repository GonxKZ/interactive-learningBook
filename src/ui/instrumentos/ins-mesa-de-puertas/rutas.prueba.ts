import { describe, expect, it } from 'vitest';
import {
  apreturas,
  conSitio,
  cruces,
  dondeEscribir,
  flujos,
  orientar,
  puntosAjenos,
  tender,
} from './rutas.ts';
import type { Grupo, Problema, Punto, Ramal } from './rutas.ts';

const grupo = (red: string, ...puntos: readonly Punto[]): Grupo => ({ red, puntos });
const problema = (cambios: Partial<Problema>): Problema => ({
  ancho: 12,
  alto: 8,
  bloques: [],
  grupos: new Map(),
  encargos: [],
  ...cambios,
});
const extremos = ({ puntos }: Ramal): readonly (Punto | undefined)[] => [puntos[0], puntos.at(-1)];

describe('tender', () => {
  it('va por el camino corto y sin pasar por encima de una pieza', () => {
    const [ramal] = tender(
      problema({
        bloques: [{ x0: 4, y0: 1, x1: 6, y1: 5 }],
        grupos: new Map([
          ['a', grupo('a', [1, 3])],
          ['b', grupo('a', [10, 3])],
        ]),
        encargos: [{ id: 'a b', desde: 'a', hasta: 'b' }],
      }),
    );
    expect(ramal?.aLaFuerza).toBe(false);
    expect(ramal && extremos(ramal)).toEqual([
      [1, 3],
      [10, 3],
    ]);
    expect(ramal?.puntos.filter(([x, y]) => x >= 4 && x <= 6 && y >= 1 && y <= 5)).toEqual([]);
  });

  it('dos cables distintos solo se cruzan en ángulo recto', () => {
    const ramales = tender(
      problema({
        grupos: new Map([
          ['a', grupo('a', [0, 4])],
          ['b', grupo('a', [11, 4])],
          ['c', grupo('c', [5, 0])],
          ['d', grupo('c', [5, 7])],
        ]),
        encargos: [
          { id: 'a b', desde: 'a', hasta: 'b' },
          { id: 'c d', desde: 'c', hasta: 'd' },
        ],
      }),
    );
    expect(cruces(ramales)).toBe(1);
    expect(apreturas(ramales)).toBe(0);
  });

  it('sale por donde se le dice, aunque el destino quede al otro lado', () => {
    const [ramal] = tender(
      problema({
        grupos: new Map<string, Grupo>([
          ['a', { red: 'a', puntos: [[2, 2]], sale: [1, 0] }],
          ['b', grupo('a', [2, 7])],
        ]),
        encargos: [{ id: 'a b', desde: 'a', hasta: 'b' }],
      }),
    );
    expect(ramal?.puntos.slice(0, 2)).toEqual([
      [2, 2],
      [3, 2],
    ]);
  });

  it('un cable más del mismo hilo se engancha en lo que ya hay', () => {
    const ramales = tender(
      problema({
        grupos: new Map([
          ['a', grupo('a', [0, 4])],
          ['b', grupo('a', [8, 4])],
          ['c', grupo('a', [4, 7])],
        ]),
        enOrden: true,
        encargos: [
          { id: 'a b', desde: 'a', hasta: 'b' },
          { id: 'a c', desde: 'a', hasta: 'c' },
        ],
      }),
    );
    const largo = ramales.reduce((suma, { puntos }) => suma + puntos.length - 1, 0);
    expect(largo).toBe(8 + 3);
  });

  it('si no hay sitio, une igual y lo dice', () => {
    const [ramal] = tender(
      problema({
        bloques: [{ x0: 5, y0: 0, x1: 5, y1: 7 }],
        grupos: new Map([
          ['a', grupo('a', [1, 1])],
          ['b', grupo('a', [9, 6])],
        ]),
        encargos: [{ id: 'a b', desde: 'a', hasta: 'b' }],
      }),
    );
    expect(ramal?.aLaFuerza).toBe(true);
    expect(ramal && extremos(ramal)).toEqual([
      [1, 1],
      [9, 6],
    ]);
  });
});

describe('orientar', () => {
  const linea = (red: string, ...puntos: readonly Punto[]): Ramal => ({
    id: '',
    red,
    puntos,
    aLaFuerza: false,
  });
  const enT = [linea('a', [0, 0], [1, 0], [2, 0], [3, 0], [4, 0]), linea('a', [2, 2], [2, 1], [2, 0])];

  it('parte en los empalmes y mide desde donde llega la tensión', () => {
    const tramos = orientar(enT, [4, 0]);
    expect(tramos.map(({ desde, hasta }) => [desde, hasta])).toEqual([
      [0, 2],
      [2, 4],
      [2, 4],
    ]);
    expect(tramos[0]?.puntos[0]).toEqual([4, 0]);
  });

  it('en una parada también se parte', () => {
    expect(orientar(enT.slice(0, 1), [0, 0], [[3, 0]]).map(({ hasta }) => hasta)).toEqual([3, 4]);
  });

  it('lo que entra por un lado sale por el otro, y por el cabo suelto no pasa nada', () => {
    const tramos = orientar(enT, [0, 0]);
    const pasa = flujos(tramos, [
      { en: [0, 0], cuanta: 1 },
      { en: [4, 0], cuanta: -1 },
    ]);
    const porFinal = new Map(tramos.map(({ puntos }, lugar) => [puntos.at(-1)?.join(' '), pasa[lugar]]));
    expect(porFinal.get('2 0')).toBe(1);
    expect(porFinal.get('4 0')).toBe(1);
    expect(porFinal.get('2 2')).toBeCloseTo(0);
  });
});

const recto = (red: string, y: number, largo: number): Ramal => ({
  id: red,
  red,
  puntos: Array.from({ length: largo + 1 }, (_, x): Punto => [x, y]),
  aLaFuerza: false,
});

describe('conSitio', () => {
  it('un cable solo tiene sitio en todo su recorrido', () => {
    const uno = recto('a', 0, 5);
    expect(conSitio([uno], new Set())).toEqual([uno.puntos]);
  });

  it('al lado de otro, solo lo que queda a más de una pista', () => {
    const [uno, otro] = [recto('a', 0, 8), recto('b', 1, 3)];
    expect(conSitio([uno], puntosAjenos([uno, otro], 'a'))).toEqual([uno.puntos.slice(5)]);
  });

  it('un punto suelto no es un trozo', () => {
    expect(conSitio([recto('a', 0, 2)], new Set(['4 0', '0 0']))).toEqual([]);
    expect(conSitio([recto('a', 0, 3)], new Set(['0 0']))).toEqual([
      [
        [2, 0],
        [3, 0],
      ],
    ]);
  });
});

describe('dondeEscribir', () => {
  it('en medio de un trozo recto, si no hay nada cerca', () => {
    expect(dondeEscribir([recto('a', 0, 8)], new Set())).toEqual([4, 0]);
  });

  it('lejos de los demás cables', () => {
    const cruza: Ramal = {
      ...recto('b', 0, 0),
      puntos: [
        [4, -1],
        [4, 0],
        [4, 1],
      ],
    };
    const ramales = [recto('a', 0, 8), cruza];
    const en = dondeEscribir(ramales.slice(0, 1), puntosAjenos(ramales, 'a'));
    expect(Math.abs((en?.[0] ?? 4) - 4)).toBeGreaterThan(1);
  });

  it('en un cable corto no hay sitio', () => {
    expect(dondeEscribir([recto('a', 0, 3)], new Set())).toBeNull();
  });
});
