/** Qué renglones se leen a la vez, y cuánto mide el más pequeño. */
import { describe, expect, it } from 'vitest';
import type { Impreso } from '../montaje/montaje.ts';
import { alcances, altoDeLosRenglones, extremosDe } from './renglones.ts';

const texto = (dice: string, en: readonly [number, number], cuerpo = 1): Impreso => ({
  texto: dice,
  en,
  cuerpo,
});

describe('alcances', () => {
  it('un texto solo llega hasta sí mismo', () => {
    expect(alcances([texto('solo', [3, 4])])).toEqual([[0, 0, 0, 0]]);
  });

  it('los del mismo cuerpo llegan todos a los mismos sitios, cada uno contado desde su centro', () => {
    const tabla = [texto('a', [-2, 0]), texto('b', [4, 0]), texto('c', [-2, 3]), texto('d', [4, 3])];
    const deSuCentro = alcances(tabla).map(([x0, x1, z0, z1], i) => {
      const [x, z] = tabla[i]?.en ?? [0, 0];
      return [x + x0, x + x1, z + z0, z + z1];
    });
    expect(deSuCentro).toEqual(tabla.map(() => [-2, 4, 0, 3]));
  });

  it('el nombre, que va en letra mayor, no espera a los renglones; y lo que está en blanco no cuenta', () => {
    const ficha = [
      texto('Nombre', [0, 0], 2),
      texto('uno', [0, 2]),
      texto('dos', [0, 3]),
      texto(' ', [0, 9]),
    ];
    expect(alcances(ficha).slice(0, 3)).toEqual([
      [0, 0, 0, 0],
      [0, 0, 0, 1],
      [0, 0, -1, 0],
    ]);
  });

  it('en una hoja doblada, cada cara va por su lado', () => {
    const hoja = [
      texto('uno', [-3, 0]),
      texto('dos', [-3, 2]),
      texto('tres', [3, 0]),
      texto('cuatro', [3, 2]),
    ];
    const deSuCara = alcances(hoja, ({ en: [x] }) => (x < 0 ? 'izquierda' : 'derecha'));
    expect(deSuCara.map(([x0, x1]) => [x0, x1])).toEqual(hoja.map(() => [0, 0]));
    expect(deSuCara.map(([, , z0, z1]) => z1 - z0)).toEqual([2, 2, 2, 2]);
  });
});

describe('altoDeLosRenglones', () => {
  /** Lo de más atrás, que tiene la z menor, se ve más pequeño. */
  const enPerspectiva = ([x, , z]: readonly [number, number, number]): readonly [number, number] => {
    const lejos = 10 - z;
    return [(x * 10) / lejos, -100 / lejos];
  };
  const [derecha, medio] = [
    [1, 0, 0],
    [0, 0, 0.5],
  ] as const;

  it('es lo que mide el más pequeño, se pregunte por el que se pregunte', () => {
    const renglones = [texto('arriba', [0, 0]), texto('en medio', [0, 1.5]), texto('abajo', [0, 3])];
    const solos = renglones.map(({ en: [x, z] }) =>
      altoDeLosRenglones(enPerspectiva, { extremos: [[x, 0, z]], derecha, medio }),
    );
    expect(solos[0]).toBeLessThan(solos[2] ?? 0);
    const juntos = alcances(renglones).map((alcance, i) => {
      const [x, z] = renglones[i]?.en ?? [0, 0];
      const extremos = extremosDe([x, 0, z], derecha, [0, 0, 1], alcance);
      return altoDeLosRenglones(enPerspectiva, { extremos, derecha, medio });
    });
    for (const junto of juntos) expect(junto).toBeCloseTo(solos[0] ?? 0, 9);
  });
});
