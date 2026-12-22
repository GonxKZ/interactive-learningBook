import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { vecinaEnOrden, vecinaHacia } from './rumbo.ts';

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

  it('entra en una parte que ocupa justo el centro de la que la contiene', () => {
    const piezas = [
      caja('hilo', 0, 0, 100, 60),
      caja('valor', 20, 10, 60, 40),
      caja('memoria', 200, 0, 100, 60),
    ];
    expect(vecinaHacia(piezas, 'hilo', 'derecha')).toBe('valor');
    expect(vecinaHacia(piezas, 'hilo', 'abajo')).toBe('valor');
    expect(vecinaHacia(piezas, 'valor', 'derecha')).toBe('memoria');
    expect(vecinaHacia(piezas, 'valor', 'izquierda')).toBe('hilo');
    expect(vecinaHacia(piezas, 'valor', 'arriba')).toBe('hilo');
  });

  it('distingue a dos que ocupan el mismo sitio: la primera contiene a la segunda', () => {
    const piezas = [caja('marco', 0, 0), caja('relleno', 0, 0)];
    expect(vecinaHacia(piezas, 'marco', 'derecha')).toBe('relleno');
    expect(vecinaHacia(piezas, 'relleno', 'izquierda')).toBe('marco');
    expect(vecinaHacia(piezas, 'relleno', 'derecha')).toBeNull();
  });
});

describe('recorrerlas todas', () => {
  const ids = fc.uniqueArray(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 12 });

  test.prop([ids])('desde la primera se llega a cada una, y se vuelve por el mismo camino', (piezas) => {
    const ida = [piezas[0] ?? ''];
    for (
      let otra = vecinaEnOrden(piezas, ida[0] ?? '', 1);
      otra !== null;
      otra = vecinaEnOrden(piezas, otra, 1)
    ) {
      ida.push(otra);
    }
    expect(ida).toEqual(piezas);
    const vuelta = [piezas.at(-1) ?? ''];
    for (
      let otra = vecinaEnOrden(piezas, vuelta[0] ?? '', -1);
      otra !== null;
      otra = vecinaEnOrden(piezas, otra, -1)
    ) {
      vuelta.push(otra);
    }
    expect(vuelta).toEqual([...piezas].reverse());
  });

  it('no se puede seguir desde donde no se está', () => {
    expect(vecinaEnOrden(['a', 'b'], 'otra', 1)).toBeNull();
  });
});
