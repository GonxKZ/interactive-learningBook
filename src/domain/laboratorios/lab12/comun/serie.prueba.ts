import { describe, expect, it } from 'vitest';
import { interpolar } from './serie.ts';
import type { Serie } from './serie.ts';

const copia: Serie = { bytes: [4, 1024, 4096], ns: [2000, 2100, 2500] };

describe('interpolar una serie medida', () => {
  it('da el valor medido en los tamaños medidos', () => {
    expect(interpolar(copia, 4)).toBe(2000);
    expect(interpolar(copia, 1024)).toBe(2100);
    expect(interpolar(copia, 4096)).toBe(2500);
  });

  it('une dos medidas vecinas con una recta', () => {
    expect(interpolar(copia, 2560)).toBe(2300);
    expect(interpolar(copia, 514)).toBeCloseTo(2050, 6);
  });

  it('por debajo de la primera medida se queda en ella', () => {
    expect(interpolar(copia, 1)).toBe(2000);
  });

  it('una sola medida vale para cualquier tamaño, y sin ninguna no hay nada que dar', () => {
    expect([1, 50, 900].map((cantidad) => interpolar({ bytes: [50], ns: [7] }, cantidad))).toEqual([7, 7, 7]);
    expect(interpolar({ bytes: [], ns: [] }, 10)).toBe(0);
  });

  it('por encima de la última sigue la recta de las dos últimas', () => {
    expect(interpolar(copia, 7168)).toBe(2900);
  });
});
