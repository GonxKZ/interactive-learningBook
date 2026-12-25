import { describe, expect, it } from 'vitest';
import {
  CUADRADO_MAS_X,
  PRODUCTO,
} from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/instrumento.ts';
import { CANDIDATAS } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/expresion.ts';
import type { Expresion } from '#dominio/instrumentos/ins-sintetizar-una-expresion-de-l/expresion.ts';
import {
  EQUIS,
  POR_LARGO,
  altoDe,
  alturaDe,
  anchuraDe,
  curvaDe,
  hazDe,
  llenasCon,
  marcasDe,
} from './curvas.ts';

const alto = altoDe(CUADRADO_MAS_X);

describe('el dibujo', () => {
  it('enseña entera la que se quiere, y algo de lo que va por debajo', () => {
    for (const objetivo of [CUADRADO_MAS_X, PRODUCTO]) {
      const suyo = altoDe(objetivo);
      expect(suyo.desde).toBeLessThan(0);
      for (const y of [0, 20]) expect(alturaDe(y, suyo)).toBeGreaterThan(0);
      expect(alturaDe(20, suyo)).toBeLessThan(1);
    }
  });

  it('cada número cae en medio de su columna', () => {
    expect(EQUIS).toHaveLength(9);
    expect([anchuraDe(-4), anchuraDe(0), anchuraDe(4)]).toEqual([0.5 / 9, 0.5, 8.5 / 9]);
  });

  it('el eje lleva pocos números, y redondos', () => {
    expect(marcasDe(alto)).toEqual([0, 10, 20]);
    expect(marcasDe(altoDe(PRODUCTO))).toEqual([0, 10, 20, 30]);
  });
});

describe('las casillas de cada largo', () => {
  const largo = (una: Expresion): number => ('hoja' in una ? 1 : largo(una.izquierda) + largo(una.derecha));

  it('cuenta cuántas hay de cada largo', () => {
    expect(POR_LARGO.map((_, i) => CANDIDATAS.filter((una) => largo(una) === i + 1).length)).toEqual([
      ...POR_LARGO,
    ]);
  });

  it('se llenan una detrás de otra, y todas a la vez no hay', () => {
    expect(llenasCon(0)).toEqual([0, 0, 0, 0]);
    expect(llenasCon(3)).toEqual([1, 0, 0, 0]);
    expect(llenasCon(3 + 27 + 243)).toEqual([1, 1, 0.5, 0]);
    expect(llenasCon(CANDIDATAS.length)).toEqual([1, 1, 1, 1]);
  });
});

describe('las curvas', () => {
  it('las que hacen la misma cuenta se dibujan una vez', () => {
    const iguales = CANDIDATAS.slice(3, 30);
    const haz = hazDe(iguales, alto);
    expect(haz.split('M').length - 1).toBeLessThan(iguales.length);
    expect(hazDe([CUADRADO_MAS_X, CUADRADO_MAS_X], alto)).toBe(hazDe([CUADRADO_MAS_X], alto));
  });

  it('pasan por los ejemplos', () => {
    // Con x = 1 da 2.
    const [x, y] = [(anchuraDe(1) * 100).toFixed(1), ((1 - alturaDe(2, alto)) * 100).toFixed(1)];
    expect(curvaDe(CUADRADO_MAS_X, alto)).toContain(`${x} ${y}`);
  });

  it('sin ninguna no se dibuja nada', () => {
    expect(hazDe([], alto)).toBe('');
  });
});
