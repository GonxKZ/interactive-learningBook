import { describe, expect, it } from 'vitest';
import { calcular, NAND_DE_UNA_CIFRA } from './alu.ts';

const TODAS = Array.from({ length: 256 }, (_, n) => n);

describe('la ALU hecha con NAND', () => {
  it('suma, hace la Y y deja pasar como la aritmética, en las 65 536 parejas', () => {
    const mal = TODAS.flatMap((a) =>
      TODAS.filter(
        (b) =>
          calcular('suma', a, b).resultado !== (a + b) % 256 ||
          calcular('y', a, b).resultado !== (a & b) ||
          calcular('pasa', a, b).resultado !== b,
      ).map((b) => [a, b]),
    );
    expect(mal).toEqual([]);
  });

  it('enseña cada cifra con su acarreo y sus puertas', () => {
    const { cifras } = calcular('suma', 5, 3);
    expect(cifras.map(({ acarreo }) => acarreo)).toEqual([1, 1, 1, 0, 0, 0, 0, 0]);
    expect(cifras.map(({ sale }) => sale)).toEqual([0, 0, 0, 1, 0, 0, 0, 0]);
    expect(cifras[0]?.entran).toEqual({ a: 1, b: 1, llega: 0 });
    expect(Object.keys(cifras[0]?.puertas ?? {})).toEqual(NAND_DE_UNA_CIFRA.map(({ id }) => id));
  });

  it('cada puerta contesta lo que contesta una NAND', () => {
    for (const { entran, puertas } of calcular('suma', 0b1011_0110, 0b0111_0011).cifras) {
      const cable = { ...entran, ...puertas };
      for (const { id, mira } of NAND_DE_UNA_CIFRA) {
        const [una, otra] = mira;
        expect(cable[id]).toBe(cable[una] === 1 && cable[otra] === 1 ? 0 : 1);
      }
    }
  });
});
