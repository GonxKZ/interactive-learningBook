import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/motor.ts';
import { escribirDefinicion } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/niveles.ts';
import { renglonesDe } from './renglones.ts';

function tras(formula: string, pasos: number): Estado {
  let estado = motor.iniciar({ formula });
  for (let paso = 0; paso < pasos; paso++) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
  return estado;
}
const escritos = (estado: Estado): readonly string[] =>
  renglonesDe(estado).map(({ u, definicion, tachada }) => {
    if (definicion === null) return `u${u} sin abrir`;
    return `${tachada ? 'tachado ' : ''}u${u} ${escribirDefinicion(definicion)}`.trim();
  });

describe('los renglones de las cantidades', () => {
  it('desde el principio hay sitio para todas', () => {
    expect(escritos(tras('A + B**C*(E+F)', 0))).toEqual([
      'u0',
      ...Array.from({ length: 9 }, (_, i) => `u${i + 1} sin abrir`),
    ]);
  });

  it('las que se quitan se quedan tachadas en su renglón, como estaban al quitarlas', () => {
    expect(escritos(tras('A + B**C*(E+F)', 17))).toEqual([
      'u0 + A + u3',
      'tachado u1 * A',
      'tachado u2 ** A',
      'u3 * u4 * u5',
      'u4 ** B ** C',
      'u5 + E + F',
      'tachado u6 * E',
      'tachado u7 ** E',
      'tachado u8 * F',
      'tachado u9 ** F',
    ]);
  });

  it('cada una va más adentro que la que la usa', () => {
    expect(renglonesDe(tras('A + B**C*(E+F)', 3)).map(({ fondo }) => fondo)).toEqual([
      0, 1, 2, 1, 2, 2, 3, 4, 3, 4,
    ]);
  });

  it('si lo escrito no es una fórmula, solo está la primera', () => {
    expect(escritos(tras('A +', 2))).toEqual(['u0']);
  });
});
