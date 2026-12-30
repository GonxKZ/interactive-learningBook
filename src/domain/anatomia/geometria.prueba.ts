import { describe, expect, it } from 'vitest';
import {
  ampliar,
  centro,
  contiene,
  cruzaElInterior,
  distanciaACaja,
  distanciaALinea,
  envolvente,
  segmentoCruzaCaja,
  puntoDentro,
  seSolapan,
} from './geometria.ts';
import type { Caja } from './geometria.ts';

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });

describe('cajas', () => {
  it('el centro está a mitad de cada lado', () => {
    expect(centro(caja(10, 20, 40, 6))).toEqual({ x: 30, y: 23 });
  });

  it('ampliar crece lo mismo por los cuatro lados, y encoger nunca da medidas negativas', () => {
    expect(ampliar(caja(10, 10, 20, 8), 3)).toEqual(caja(7, 7, 26, 14));
    expect(ampliar(caja(10, 10, 20, 8), -6)).toEqual(caja(16, 14, 8, 0));
    expect(ampliar(caja(10, 10, 4, 4), -6)).toEqual(caja(12, 12, 0, 0));
  });

  it('dos cajas que solo se tocan por un borde no se solapan', () => {
    const a = caja(0, 0, 10, 10);
    expect(seSolapan(a, caja(10, 0, 10, 10))).toBe(false);
    expect(seSolapan(a, caja(0, 10, 10, 10))).toBe(false);
    expect(seSolapan(a, caja(9.5, 9.5, 10, 10))).toBe(true);
    expect(seSolapan(a, caja(2, 2, 1, 1))).toBe(true);
    expect(seSolapan(a, caja(-5, 4, 30, 1))).toBe(true);
  });

  it('una caja sin área no se solapa con nada', () => {
    expect(seSolapan(caja(0, 0, 10, 10), caja(5, 0, 0, 10))).toBe(false);
  });

  it('contener admite compartir el borde', () => {
    const a = caja(0, 0, 10, 10);
    expect(contiene(a, a)).toBe(true);
    expect(contiene(a, caja(0, 0, 10, 5))).toBe(true);
    expect(contiene(a, caja(5, 5, 6, 1))).toBe(false);
    expect(contiene(a, caja(-1, 2, 3, 3))).toBe(false);
    expect(contiene(a, caja(2, -1, 3, 3))).toBe(false);
    expect(contiene(a, caja(2, 2, 3, 9))).toBe(false);
  });

  it('la envolvente abarca a todas las cajas, y sin cajas no hay envolvente', () => {
    expect(envolvente([caja(0, 5, 10, 10), caja(20, -5, 5, 5), caja(3, 3, 1, 30)])).toEqual(
      caja(0, -5, 25, 38),
    );
    expect(envolvente([])).toBeNull();
  });
});

describe('puntos y segmentos', () => {
  const a = caja(10, 10, 20, 10);

  it('un punto del borde está dentro si se admite el borde, y fuera si no', () => {
    expect(puntoDentro({ x: 10, y: 15 }, a, 'con-borde')).toBe(true);
    expect(puntoDentro({ x: 10, y: 15 }, a, 'sin-borde')).toBe(false);
    expect(puntoDentro({ x: 20, y: 15 }, a, 'sin-borde')).toBe(true);
    expect(puntoDentro({ x: 31, y: 15 }, a, 'con-borde')).toBe(false);
    expect(puntoDentro({ x: 20, y: 9 }, a, 'con-borde')).toBe(false);
    expect(puntoDentro({ x: 20, y: 20 }, a, 'con-borde')).toBe(true);
  });

  it('un segmento que atraviesa la caja cruza su interior', () => {
    expect(cruzaElInterior({ x: 0, y: 15 }, { x: 40, y: 15 }, a)).toBe(true);
    expect(cruzaElInterior({ x: 20, y: 0 }, { x: 20, y: 40 }, a)).toBe(true);
    expect(cruzaElInterior({ x: 15, y: 12 }, { x: 16, y: 12 }, a)).toBe(true);
  });

  it('un segmento que corre por el borde o se queda fuera no lo cruza', () => {
    expect(cruzaElInterior({ x: 0, y: 10 }, { x: 40, y: 10 }, a)).toBe(false);
    expect(cruzaElInterior({ x: 30, y: 0 }, { x: 30, y: 40 }, a)).toBe(false);
    expect(cruzaElInterior({ x: 0, y: 5 }, { x: 40, y: 5 }, a)).toBe(false);
    expect(cruzaElInterior({ x: 0, y: 15 }, { x: 10, y: 15 }, a)).toBe(false);
    expect(cruzaElInterior({ x: 30, y: 15 }, { x: 50, y: 15 }, a)).toBe(false);
  });

  it('la distancia a una caja es cero dentro y la de cada eje fuera', () => {
    expect(distanciaACaja({ x: 20, y: 15 }, a)).toBe(0);
    expect(distanciaACaja({ x: 0, y: 15 }, a)).toBe(10);
    expect(distanciaACaja({ x: 35, y: 30 }, a)).toBe(15);
    expect(distanciaACaja({ x: 20, y: 0 }, a)).toBe(10);
  });

  it('la distancia a una línea quebrada es la que hay a su tramo más cercano, sin pasarse de las puntas', () => {
    const codo = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 30 },
    ];
    expect(distanciaALinea({ x: 20, y: 0 }, codo)).toBe(0);
    expect(distanciaALinea({ x: 20, y: -7 }, codo)).toBe(7);
    expect(distanciaALinea({ x: 46, y: 15 }, codo)).toBe(6);
    expect(distanciaALinea({ x: 30, y: 8 }, codo)).toBe(8);
    expect(distanciaALinea({ x: 33, y: 8 }, codo)).toBe(7);
    expect(distanciaALinea({ x: -3, y: -4 }, codo)).toBe(5);
    expect(distanciaALinea({ x: 43, y: 34 }, codo)).toBe(5);
    expect(distanciaALinea({ x: 3, y: 4 }, [{ x: 0, y: 0 }])).toBe(5);
    expect(distanciaALinea({ x: 3, y: 4 }, [])).toBe(Infinity);
  });

  it('la distancia a una línea inclinada es la perpendicular', () => {
    const cuesta = [
      { x: 0, y: 0 },
      { x: 40, y: 30 },
    ];
    expect(distanciaALinea({ x: 17, y: 19 }, cuesta)).toBeCloseTo(5, 10);
  });

  it('un segmento en cualquier ángulo cruza la caja si entra en su interior', () => {
    expect(segmentoCruzaCaja({ x: 0, y: 0 }, { x: 40, y: 30 }, a)).toBe(true);
    expect(segmentoCruzaCaja({ x: 0, y: 30 }, { x: 40, y: 0 }, a)).toBe(true);
    expect(segmentoCruzaCaja({ x: 0, y: 0 }, { x: 9, y: 40 }, a)).toBe(false);
    expect(segmentoCruzaCaja({ x: 0, y: 0 }, { x: 10, y: 10 }, a)).toBe(false);
    expect(segmentoCruzaCaja({ x: 30, y: 20 }, { x: 50, y: 40 }, a)).toBe(false);
    expect(segmentoCruzaCaja({ x: 0, y: 10 }, { x: 40, y: 10 }, a)).toBe(false);
    expect(segmentoCruzaCaja({ x: 20, y: 15 }, { x: 20, y: 15 }, a)).toBe(true);
    expect(segmentoCruzaCaja({ x: 10, y: 15 }, { x: 10, y: 15 }, a)).toBe(false);
    expect(segmentoCruzaCaja({ x: 25, y: 0 }, { x: 29, y: 12 }, a)).toBe(true);
    expect(segmentoCruzaCaja({ x: 25, y: 0 }, { x: 35, y: 12 }, a)).toBe(false);
  });
});
