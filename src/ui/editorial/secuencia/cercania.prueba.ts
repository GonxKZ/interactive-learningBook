import { describe, expect, it } from 'vitest';
import { lejosDeLaCaja, lejosDelSegmento } from './cercania.ts';

describe('lo más cercano a un dedo', () => {
  it('a una flecha, en perpendicular mientras caiga dentro y si no hasta su punta', () => {
    const [desde, hasta] = [
      { x: 10, y: 10 },
      { x: 50, y: 10 },
    ];
    expect(lejosDelSegmento({ x: 30, y: 17 }, desde, hasta)).toBe(7);
    expect(lejosDelSegmento({ x: 53, y: 14 }, desde, hasta)).toBe(5);
    expect(lejosDelSegmento({ x: 7, y: 6 }, desde, hasta)).toBe(5);
    expect(lejosDelSegmento({ x: 7, y: 6 }, desde, desde)).toBe(5);
    expect(lejosDelSegmento({ x: 0, y: 10 }, { x: 0, y: 0 }, { x: 10, y: 10 })).toBeCloseTo(
      Math.SQRT1_2 * 10,
    );
  });

  it('a una barra, nada si está dentro', () => {
    const caja = { left: 10, right: 22, top: 100, bottom: 300 };
    expect(lejosDeLaCaja({ x: 15, y: 200 }, caja)).toBe(0);
    expect(lejosDeLaCaja({ x: 25, y: 200 }, caja)).toBe(3);
    expect(lejosDeLaCaja({ x: 4, y: 92 }, caja)).toBe(10);
    expect(lejosDeLaCaja({ x: 25, y: 304 }, caja)).toBe(5);
  });
});
