import { describe, expect, it } from 'vitest';
import { diceQuiza, formula, PREGUNTAS, preguntaDe, sitiosDe, unosCon } from './filtro.ts';

/** En tanto por ciento, con las decimales que escribe el capítulo. */
const porCiento = (bits: number, sitios: number, claves: number, decimales: number): string =>
  (100 * formula({ bits, sitios }, claves)).toFixed(decimales);

describe('la fórmula', () => {
  it('da lo que hay en la tabla del capítulo, con diez bits por clave', () => {
    const tabla: readonly (readonly [number, string])[] = [
      [1, '9.516'],
      [2, '3.286'],
      [5, '0.943'],
      [7, '0.819'],
      [8, '0.846'],
      [14, '1.898'],
    ];
    for (const [sitios, dice] of tabla) expect(porCiento(1000, sitios, 100, 3)).toBe(dice);
  });

  it('da lo que dice la solución del ejercicio, con ocho', () => {
    expect([4, 5, 6, 7].map((sitios) => porCiento(800, sitios, 100, 2))).toEqual([
      '2.40',
      '2.17',
      '2.16',
      '2.29',
    ]);
  });
});

describe('el filtro', () => {
  const filtro = { bits: 640, sitios: 7 };

  it('da siempre los mismos sitios a la misma clave, y todos caen dentro', () => {
    const suyos = sitiosDe(12, filtro);
    expect(suyos).toHaveLength(7);
    expect(sitiosDe(12, filtro)).toEqual(suyos);
    expect(suyos.every((sitio) => Number.isInteger(sitio) && sitio >= 0 && sitio < 640)).toBe(true);
  });

  it('tiene a uno los de las claves que se han metido, y ninguno más', () => {
    expect(unosCon(filtro, 0).size).toBe(0);
    expect([...unosCon(filtro, 1)].toSorted((a, b) => a - b)).toEqual(
      [...new Set(sitiosDe(0, filtro))].toSorted((a, b) => a - b),
    );
  });

  it('dice «quizá» solo si están a uno todos los sitios de la clave', () => {
    const suyos = sitiosDe(12, filtro);
    expect(diceQuiza(12, filtro, new Set(suyos))).toBe(true);
    for (const falta of suyos)
      expect(diceQuiza(12, filtro, new Set(suyos.filter((sitio) => sitio !== falta)))).toBe(false);
  });

  it('con siete sitios se queda medio lleno, y con catorce, a tres cuartos', () => {
    expect(unosCon(filtro, 64).size / 640).toBeCloseTo(0.5, 1);
    expect(unosCon({ ...filtro, sitios: 14 }, 64).size / 640).toBeCloseTo(0.75, 1);
  });

  it('falla más o menos lo que dice la fórmula', () => {
    for (const bitsPorClave of [8, 10])
      for (const sitios of [1, 3, 5, 7, 9, 14]) {
        const este = { bits: 64 * bitsPorClave, sitios };
        const unos = unosCon(este, 64);
        const fallos = Array.from({ length: PREGUNTAS }, (_, i) => preguntaDe(i)).filter((clave) =>
          diceQuiza(clave, este, unos),
        ).length;
        const esperados = PREGUNTAS * formula(este, 64);
        // Con mil preguntas y un filtro tan pequeño, lo que se aparta de la media.
        expect(Math.abs(fallos - esperados)).toBeLessThan(3 * Math.sqrt(esperados) + 0.35 * esperados);
      }
  });
});
