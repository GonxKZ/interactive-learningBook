/** Qué renglones se leen a la vez, y cuánto mide el más pequeño. */
import { describe, expect, it } from 'vitest';
import type { Impreso } from '../montaje/montaje.ts';
import { alcances, altoDeLosRenglones, extremosDe } from './renglones.ts';

const texto = (dice: string, en: readonly [number, number], cuerpo = 1): Impreso => ({
  texto: dice,
  en,
  cuerpo,
});

/** Dónde están, en la cara, los textos que quedan en el borde del grupo de cada uno. */
const bordes = (
  impresos: readonly Impreso[],
  caraDe?: (impreso: Impreso) => string,
): readonly (readonly (readonly [number, number])[])[] =>
  alcances(impresos, caraDe).map((alcance, i) => {
    const [x, z] = impresos[i]?.en ?? [0, 0];
    return alcance.map(([dx, dz]) => [x + dx, z + dz] as const).toSorted(([a, b], [c, d]) => a - c || b - d);
  });

describe('alcances', () => {
  it('un texto solo llega hasta sí mismo', () => {
    expect(alcances([texto('solo', [3, 4])])).toEqual([[[0, 0]]]);
  });

  it('los del mismo cuerpo llegan todos a los mismos sitios, cada uno contado desde su centro', () => {
    const tabla = [
      texto('a', [-2, 0]),
      texto('b', [1, 0]),
      texto('c', [4, 0]),
      texto('d', [-2, 3]),
      texto('e', [4, 3]),
    ];
    // El del medio de la fila no está en el borde de ningún lado: el más pequeño nunca es él.
    const enLasPuntas = [
      [-2, 0],
      [-2, 3],
      [4, 0],
      [4, 3],
    ];
    expect(bordes(tabla)).toEqual(tabla.map(() => enLasPuntas));
  });

  it('donde no hay texto no se mira: en una ele, la esquina vacía no cuenta', () => {
    const ele = [
      texto('a', [-10, 6]),
      texto('b', [-10, 3]),
      texto('0', [-7, 0]),
      texto('256', [0, 0]),
      texto('512', [7, 0]),
    ];
    const conTexto = ele.map(({ en }) => en);
    for (const borde of bordes(ele)) for (const punto of borde) expect(conTexto).toContainEqual(punto);
    expect(bordes(ele)[0]).toHaveLength(4);
  });

  it('si hay más textos en el borde de los que caben, se miran las cuatro esquinas de lo que ocupan', () => {
    const rueda = Array.from({ length: 16 }, (_, i) => {
      const vuelta = (i / 16) * Math.PI * 2;
      return texto(String(i), [4 * Math.cos(vuelta), 4 * Math.sin(vuelta)]);
    });
    for (const borde of bordes(rueda)) {
      expect(borde).toHaveLength(4);
      for (const [x, z] of borde) {
        expect(Math.abs(x)).toBeCloseTo(4, 9);
        expect(Math.abs(z)).toBeCloseTo(4, 9);
      }
    }
  });

  it('el nombre, que va en letra mayor, no espera a los renglones; y lo que está en blanco no cuenta', () => {
    const ficha = [
      texto('Nombre', [0, 0], 2),
      texto('uno', [0, 2]),
      texto('dos', [0, 3]),
      texto(' ', [0, 9]),
    ];
    const losDos = [
      [0, 2],
      [0, 3],
    ];
    expect(bordes(ficha).slice(0, 3)).toEqual([[[0, 0]], losDos, losDos]);
  });

  it('en una hoja doblada, cada cara va por su lado', () => {
    const hoja = [
      texto('uno', [-3, 0]),
      texto('dos', [-3, 2]),
      texto('tres', [3, 0]),
      texto('cuatro', [3, 2]),
    ];
    const deSuCara = bordes(hoja, ({ en: [x] }) => (x < 0 ? 'izquierda' : 'derecha'));
    expect(deSuCara).toEqual(
      hoja.map(({ en: [x] }) => [
        [x, 0],
        [x, 2],
      ]),
    );
  });
});

describe('altoDeLosRenglones', () => {
  type Vista = (p: readonly [number, number, number]) => readonly [number, number];
  /** Lo de más atrás, que tiene la z menor, se ve más pequeño. */
  const deFrente: Vista = ([x, , z]) => {
    const lejos = 10 - z;
    return [(x * 10) / lejos, -100 / lejos];
  };
  /** Con la cámara a la derecha, lo de la izquierda también está más lejos. */
  const deLado: Vista = ([x, , z]) => {
    const lejos = 20 - z - x;
    return [((x - z) * 10) / lejos, -100 / lejos];
  };
  const [derecha, medio] = [
    [1, 0, 0],
    [0, 0, 0.5],
  ] as const;

  const solos = (vista: Vista, renglones: readonly Impreso[]): readonly number[] =>
    renglones.map(({ en: [x, z] }) => altoDeLosRenglones(vista, { extremos: [[x, 0, z]], derecha, medio }));
  const juntos = (vista: Vista, renglones: readonly Impreso[]): readonly number[] =>
    alcances(renglones).map((alcance, i) => {
      const [x, z] = renglones[i]?.en ?? [0, 0];
      const extremos = extremosDe([x, 0, z], derecha, [0, 0, 1], alcance);
      return altoDeLosRenglones(vista, { extremos, derecha, medio });
    });

  it('es lo que mide el más pequeño, se pregunte por el que se pregunte', () => {
    const renglones = [texto('arriba', [0, 0]), texto('en medio', [0, 1.5]), texto('abajo', [0, 3])];
    const [arriba = 0, , abajo = 0] = solos(deFrente, renglones);
    expect(arriba).toBeLessThan(abajo);
    for (const junto of juntos(deFrente, renglones)) expect(junto).toBeCloseTo(arriba, 9);
  });

  it('en una ele, es lo que mide un texto y no la esquina de atrás, que está vacía', () => {
    // Los nombres de las filas, a la izquierda; los de las columnas, detrás. Donde se cruzarían no hay ninguno.
    const ele = [texto('a', [-6, 0]), texto('b', [-6, 4]), texto('0', [0, -4]), texto('256', [6, -4])];
    const elMasPequeno = Math.min(...solos(deLado, ele));
    const [enLaEsquinaVacia] = solos(deLado, [texto('nadie', [-6, -4])]);
    expect(enLaEsquinaVacia).toBeLessThan(elMasPequeno * 0.95);
    for (const junto of juntos(deLado, ele)) expect(junto).toBeCloseTo(elMasPequeno, 9);
  });
});
