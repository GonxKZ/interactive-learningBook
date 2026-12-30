import { describe, expect, it, test } from 'vitest';
import { despuesDe, SEMANTICAS } from '#dominio/instrumentos/ins-semanticas-de-evaluacion/motor.ts';
import type {
  Configuracion,
  Parada,
  Semantica,
} from '#dominio/instrumentos/ins-semanticas-de-evaluacion/motor.ts';
import { daRodeo, esFinal, rastroDe, sitioDe } from './calle.ts';

function caminoDe(semantica: Semantica, con: Configuracion): readonly Parada[] {
  const camino: Parada[] = ['llama'];
  for (let sigue = despuesDe(semantica, 'llama', con); sigue !== null;) {
    camino.push(sigue);
    sigue = despuesDe(semantica, sigue, con);
  }
  return camino;
}
const FALLA: Configuracion = { saldo: 100, gasto: 300, manejador: 'avisa' };

describe('el rastro', () => {
  it('va siempre hacia la derecha, pase lo que pase', () => {
    for (const semantica of SEMANTICAS)
      for (const gasto of [30, 300])
        for (const manejador of ['avisa', 'lanza'] as const) {
          const xs = rastroDe(caminoDe(semantica, { saldo: 100, gasto, manejador })).map(({ x }) => x);
          expect(xs).toEqual(xs.toSorted((una, otra) => una - otra));
        }
  });

  test.each<[Semantica, readonly (readonly [number, number])[]]>([
    [
      'ignore',
      [
        [0, 0],
        [0.4, 1],
        [2.6, 1],
        [3, 0],
        [4, 0],
      ],
    ],
    [
      'observe',
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
        [4, 0],
      ],
    ],
    [
      'enforce',
      [
        [0, 0],
        [1, 0],
        [2, 0],
        [2.5, 0],
      ],
    ],
    [
      'quick-enforce',
      [
        [0, 0],
        [1, 0],
        [1.5, 0],
      ],
    ],
  ])('el de %s, con la condición falsa', (semantica, puntos) => {
    expect(rastroDe(caminoDe(semantica, FALLA)).map(({ x, y }) => [x, y])).toEqual(puntos);
  });

  it('la excepción va por debajo y vuelve a subir', () => {
    const camino = caminoDe('enforce', { ...FALLA, manejador: 'lanza' });
    expect(camino.at(-1)).toBe('sigue');
    expect(rastroDe(camino).slice(-4)).toEqual([
      { x: 2.4, y: 1 },
      { x: 3, y: 1 },
      { x: 3.6, y: 1 },
      { x: 4, y: 0 },
    ]);
  });

  it('un final está entre dos estaciones', () => {
    expect(esFinal('cae')).toBe(true);
    expect(esFinal('sigue')).toBe(false);
    expect(sitioDe('acaba')).toBe(2.5);
    expect(daRodeo('manejador', 'cuerpo')).toBe(false);
  });
});
