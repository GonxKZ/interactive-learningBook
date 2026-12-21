import { describe, expect, it } from 'vitest';
import { ampliar, area, contiene, interseccion, sobresale, union } from './caja.ts';

const caja = (x: number, y: number, ancho: number, alto: number) => ({ x, y, ancho, alto });

describe('cajas', () => {
  it('la intersección de dos cajas que se cruzan es la zona común', () => {
    expect(interseccion(caja(0, 0, 10, 10), caja(6, 4, 10, 10))).toEqual(caja(6, 4, 4, 6));
  });

  it('dos cajas que solo se tocan por el borde no se cruzan', () => {
    expect(interseccion(caja(0, 0, 10, 10), caja(10, 0, 5, 5))).toBeNull();
    expect(interseccion(caja(0, 0, 10, 10), caja(0, 10, 5, 5))).toBeNull();
    expect(interseccion(caja(0, 0, 10, 10), caja(20, 20, 5, 5))).toBeNull();
  });

  it('el área de una caja vacía es cero', () => {
    expect(area(caja(3, 3, 4, 5))).toBe(20);
    expect(area(caja(3, 3, 0, 5))).toBe(0);
  });

  it('contener admite una tolerancia y nada más', () => {
    expect(contiene(caja(0, 0, 100, 20), caja(10, 2, 50, 16))).toBe(true);
    expect(contiene(caja(0, 0, 100, 20), caja(10, 2, 91, 16))).toBe(false);
    expect(contiene(caja(0, 0, 100, 20), caja(10, 2, 91, 16), 1)).toBe(true);
    expect(contiene(caja(0, 0, 100, 20), caja(-2, 2, 50, 16), 1)).toBe(false);
    expect(contiene(caja(0, 0, 100, 20), caja(10, -1.5, 50, 16), 1)).toBe(false);
    expect(contiene(caja(0, 0, 100, 20), caja(10, 5, 50, 16.5), 1)).toBe(false);
  });

  it('cuánto sobresale una caja de otra, lado por lado', () => {
    expect(sobresale(caja(-3, 5, 120, 30), caja(0, 0, 100, 30))).toEqual({
      izquierda: 3,
      derecha: 17,
      arriba: 0,
      abajo: 5,
    });
    expect(sobresale(caja(10, 10, 5, 5), caja(0, 0, 100, 100))).toEqual({
      izquierda: 0,
      derecha: 0,
      arriba: 0,
      abajo: 0,
    });
  });

  it('la unión abarca todas las cajas', () => {
    expect(union([caja(10, 10, 5, 5), caja(0, 20, 3, 3), caja(12, 0, 30, 2)])).toEqual(caja(0, 0, 42, 23));
    expect(union([])).toBeNull();
  });

  it('ampliar crece por los cuatro lados', () => {
    expect(ampliar(caja(10, 10, 5, 5), 2)).toEqual(caja(8, 8, 9, 9));
  });
});
