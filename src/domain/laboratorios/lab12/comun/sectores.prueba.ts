import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { agrupar, lineaDelSector, sectorDe, sectoresDe } from './sectores.ts';

const conPaso = (paso: number, desde = 0): number[] =>
  Array.from({ length: 32 }, (_, carril) => desde + 4 * paso * carril);

describe('sectores y líneas de la memoria global', () => {
  it('un sector son 32 bytes y una línea, cuatro sectores', () => {
    expect([0, 31, 32, 127, 128].map(sectorDe)).toEqual([0, 0, 1, 3, 4]);
    expect([0, 3, 4, 7, 8].map(lineaDelSector)).toEqual([0, 0, 1, 1, 2]);
  });

  it('32 palabras seguidas caben en una línea, ocho carriles por sector', () => {
    expect(agrupar(conPaso(1))).toEqual([
      {
        linea: 0,
        sectores: [0, 1, 2, 3].map((sector) => ({
          sector,
          carriles: Array.from({ length: 8 }, (_, k) => 8 * sector + k),
        })),
      },
    ]);
  });

  it('empezar cuatro bytes más allá toca un sector más, en otra línea', () => {
    const lineas = agrupar(conPaso(1, 4));
    expect(lineas.map(({ linea, sectores }) => [linea, sectores.map(({ sector }) => sector)])).toEqual([
      [0, [0, 1, 2, 3]],
      [1, [4]],
    ]);
    expect(lineas[1]?.sectores[0]?.carriles).toEqual([31]);
  });

  it('a partir de ocho palabras de paso cada carril tiene su sector', () => {
    expect([1, 2, 3, 4, 7, 8, 9, 16, 64].map((paso) => sectoresDe(conPaso(paso)).length)).toEqual([
      4, 8, 12, 16, 28, 32, 32, 32, 32,
    ]);
  });

  it('las líneas salen en el orden de los carriles, y los sectores de cada una, de menor a mayor', () => {
    expect(agrupar([300, 100, 40, 260, 128])).toEqual([
      {
        linea: 2,
        sectores: [
          { sector: 8, carriles: [3] },
          { sector: 9, carriles: [0] },
        ],
      },
      {
        linea: 0,
        sectores: [
          { sector: 1, carriles: [2] },
          { sector: 3, carriles: [1] },
        ],
      },
      { linea: 1, sectores: [{ sector: 4, carriles: [4] }] },
    ]);
  });

  it('cada carril sale una vez, en el sector de su dirección', () => {
    const direcciones = fc.array(
      fc.nat({ max: 1000 }).map((palabra) => palabra * 4),
      { minLength: 1, maxLength: 32 },
    );
    fc.assert(
      fc.property(direcciones, (lista) => {
        const lineas = agrupar(lista);
        const sectores = lineas.flatMap(({ linea, sectores: suyos }) =>
          suyos.map((pedido) => ({ linea, ...pedido })),
        );
        expect(sectores.flatMap(({ carriles }) => carriles).toSorted((a, b) => a - b)).toEqual(
          lista.map((_, carril) => carril),
        );
        for (const { linea, sector, carriles } of sectores) {
          expect(lineaDelSector(sector)).toBe(linea);
          expect(carriles.every((carril) => sectorDe(lista[carril] ?? -1) === sector)).toBe(true);
        }
        expect(sectores.map(({ sector }) => sector).toSorted((a, b) => a - b)).toEqual(sectoresDe(lista));
        expect(new Set(lineas.map(({ linea }) => linea)).size).toBe(lineas.length);
      }),
    );
  });
});
