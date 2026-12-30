import { describe, expect, it } from 'vitest';
import { medida } from './escala.ts';
import { cuadro, T } from './pelicula.ts';
import { ESTRATOS, perfil, tDe, xDe, yDe } from './perfil.ts';

const uno = perfil(1000, 100, 64);

describe('el perfil de la inmersión', () => {
  it('cabe en su sitio, de la primera raya a la última', () => {
    expect(uno.puntos).toHaveLength(65);
    for (const [x, y] of uno.puntos) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1000);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });

  it('dice lo que mide la película en ese momento', () => {
    const [x, y] = uno.puntos[32] ?? [0, 0];
    expect(y).toBeCloseTo(yDe(uno, cuadro(tDe(uno, x)).ancho), 6);
  });

  it('empieza y acaba arriba y tiene el fondo en la parada del canal', () => {
    const honda = Math.max(...uno.puntos.map(([, y]) => y));
    const [x] = uno.puntos.find(([, y]) => y === honda) ?? [0];
    expect(tDe(uno, x)).toBeGreaterThanOrEqual(T.canal - 0.6);
    expect(tDe(uno, x)).toBeLessThanOrEqual(T.sale + 0.6);
  });

  it('el dedo y el segundo se corresponden, y fuera del papel no se sale de la película', () => {
    expect(tDe(uno, xDe(uno, 14))).toBeCloseTo(14, 9);
    expect(tDe(uno, -50)).toBe(0);
    expect(tDe(uno, 5000)).toBe(T.fin);
  });

  it('los estratos van de grande a pequeño', () => {
    const tamanos = ESTRATOS.map(({ desde }) => desde);
    expect(tamanos).toEqual([...tamanos].sort((a, b) => b - a));
  });

  it.each([
    [5.33, '5,3 m'],
    [1, '1 m'],
    [0.142, '14 cm'],
    [0.00458, '4,6 mm'],
    [0.000616, '616 µm'],
    [1.28e-6, '1,3 µm'],
    [9.93e-9, '9,9 nm'],
  ])('escribe %f metros como «%s»', (metros, texto) => {
    expect(medida(metros)).toBe(texto);
  });
});
