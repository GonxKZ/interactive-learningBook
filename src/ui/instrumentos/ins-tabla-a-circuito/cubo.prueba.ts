import { describe, expect, it } from 'vitest';
import { contiene } from '#dominio/circuitos/simplificar.ts';
import { ARISTAS, ESQUINAS, esquinasDe, sitioDe } from './cubo.ts';

const seDiferencianEn = (uno: string, otro: string): number =>
  Array.from(uno).filter((bit, lugar) => bit !== otro[lugar]).length;

const PRODUCTOS = ['0', '1', '-'].flatMap((a) =>
  ['0', '1', '-'].flatMap((b) => ['0', '1', '-'].map((c) => `${a}${b}${c}`)),
);

describe('el cubo', () => {
  it('tiene doce aristas, y cada una cambia una sola entrada', () => {
    expect(ARISTAS).toHaveLength(12);
    expect(new Set(ARISTAS.map((arista) => arista.join())).size).toBe(12);
    for (const [uno, otro] of ARISTAS) expect(seDiferencianEn(uno, otro)).toBe(1);
  });

  it('ninguna esquina cae encima de otra, y todas caben en su sitio', () => {
    const sitios = ESQUINAS.map(sitioDe);
    for (const [i, [x, y]] of sitios.entries()) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(100);
      for (const [otraX, otraY] of sitios.slice(i + 1))
        expect(Math.hypot(x - otraX, y - otraY)).toBeGreaterThan(40);
    }
  });
});

describe('las esquinas de un producto', () => {
  it.each(PRODUCTOS.filter((producto) => producto !== '---'))(
    'las de %s son las filas que cubre',
    (producto) => {
      const suyas = ESQUINAS.filter((_, fila) => contiene(producto, fila));
      expect(esquinasDe(producto).toSorted()).toEqual(suyas);
    },
  );

  it.each(PRODUCTOS)('las de %s van de una a la de al lado', (producto) => {
    const suyas = esquinasDe(producto);
    for (const [i, esquina] of suyas.entries())
      if (suyas.length > 1) expect(seDiferencianEn(esquina, suyas[(i + 1) % suyas.length] ?? '')).toBe(1);
  });

  it('del cubo entero da solo el contorno', () => {
    expect(esquinasDe('---')).toHaveLength(6);
  });
});
