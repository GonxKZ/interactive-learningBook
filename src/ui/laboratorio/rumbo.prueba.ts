import { describe, expect, it } from 'vitest';
import { vecinaHacia } from './rumbo.ts';

const caja = (id: string, x: number, y: number, ancho = 10, alto = 10) => ({ id, x, y, ancho, alto });
const rejilla = [caja('a', 0, 0), caja('b', 20, 0), caja('c', 40, 1), caja('d', 0, 20), caja('e', 21, 20)];

describe('la pieza que hay al lado', () => {
  it('es la más cercana en esa dirección', () => {
    expect(vecinaHacia(rejilla, 'a', 'derecha')).toBe('b');
    expect(vecinaHacia(rejilla, 'c', 'izquierda')).toBe('b');
    expect(vecinaHacia(rejilla, 'b', 'abajo')).toBe('e');
    expect(vecinaHacia(rejilla, 'd', 'arriba')).toBe('a');
  });

  it('prefiere la que está enfrente a la que está cerca pero en diagonal', () => {
    const piezas = [caja('a', 0, 0), caja('diagonal', 12, 14), caja('enfrente', 26, 0)];
    expect(vecinaHacia(piezas, 'a', 'derecha')).toBe('enfrente');
  });

  it('no existe si no hay nada hacia ese lado o no se sabe de dónde se sale', () => {
    expect(vecinaHacia(rejilla, 'a', 'izquierda')).toBeNull();
    expect(vecinaHacia(rejilla, 'nada', 'derecha')).toBeNull();
    expect(vecinaHacia([], 'a', 'derecha')).toBeNull();
  });

  it('entra en las partes de una pieza y sale de ellas', () => {
    const piezas = [caja('fuera', 0, 0, 100, 100), caja('dentro', 60, 45), caja('otra', 200, 45)];
    expect(vecinaHacia(piezas, 'fuera', 'derecha')).toBe('dentro');
    expect(vecinaHacia(piezas, 'dentro', 'derecha')).toBe('otra');
    expect(vecinaHacia(piezas, 'dentro', 'izquierda')).toBe('fuera');
  });
});
