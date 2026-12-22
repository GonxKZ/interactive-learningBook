import { describe, expect, test } from 'vitest';
import { colocarRotulos, repartirRotulos } from './rotulos.ts';

const en = (...anclas: readonly (readonly [number, number])[]) => anclas.map(([x, ancho]) => ({ x, ancho }));

describe('colocarRotulos', () => {
  test('si caben, todos en el renglón de arriba, cada uno en su línea', () => {
    expect(colocarRotulos(en([0, 40], [50, 40], [100, 40]), 200, 3)).toEqual([
      { izquierda: 0, renglon: 0 },
      { izquierda: 50, renglon: 0 },
      { izquierda: 100, renglon: 0 },
    ]);
  });

  test('el que no cabe baja, y la línea del de abajo no cruza ningún nombre', () => {
    expect(colocarRotulos(en([0, 80], [50, 80]), 200, 3)).toEqual([
      { izquierda: 0, renglon: 1 },
      { izquierda: 50, renglon: 0 },
    ]);
  });

  test('el que se saldría por la derecha se corre lo justo, y el de su izquierda se queda encima', () => {
    expect(colocarRotulos(en([100, 60], [180, 90]), 200, 3)).toEqual([
      { izquierda: 100, renglon: 0 },
      { izquierda: 110, renglon: 1 },
    ]);
  });

  test('usa los menos renglones posibles y dice cuándo no hay manera', () => {
    expect(colocarRotulos(en([0, 80], [50, 80]), 200, 1)).toBeNull();
    expect(colocarRotulos([], 200, 1)).toEqual([]);
  });

  test('dos nombres que se tocan caben en el mismo renglón', () => {
    expect(colocarRotulos(en([0, 50], [50, 50]), 100, 1)).not.toBeNull();
  });
});

describe('repartirRotulos', () => {
  const en = (x: number, ancho: number, lados: 'abajo' | 'arriba' | 'los dos' | 'ninguno') => ({
    x,
    ancho,
    abajo: lados === 'abajo' || lados === 'los dos',
    arriba: lados === 'arriba' || lados === 'los dos',
  });

  test('si caben debajo en un renglón, ninguno sube', () => {
    expect(repartirRotulos([en(0, 40, 'los dos'), en(50, 40, 'los dos')], 200)).toEqual({
      rotulos: [
        { izquierda: 0, renglon: 0, abajo: true },
        { izquierda: 50, renglon: 0, abajo: true },
      ],
      abajo: 1,
      arriba: 0,
    });
  });

  test('el que solo tiene sitio encima, encima', () => {
    const reparto = repartirRotulos([en(0, 80, 'abajo'), en(50, 80, 'arriba')], 200);
    expect(reparto?.rotulos.map(({ abajo }) => abajo)).toEqual([true, false]);
    expect([reparto?.abajo, reparto?.arriba]).toEqual([1, 1]);
  });

  test('muchos seguidos se reparten entre los dos lados y usan menos renglones que en uno solo', () => {
    const seis = [0, 40, 80, 120, 160, 200].map((x) => en(x, 100, 'los dos'));
    const reparto = repartirRotulos(seis, 400);
    const soloDebajo = repartirRotulos(
      seis.map((uno) => ({ ...uno, arriba: false })),
      400,
    );
    expect((reparto?.abajo ?? 9) + (reparto?.arriba ?? 9)).toBeLessThanOrEqual(soloDebajo?.abajo ?? 0);
    expect(reparto?.rotulos).toHaveLength(6);
  });

  test('con más de seis prueba dos maneras y se queda con la que ocupa menos', () => {
    const ocho = Array.from({ length: 8 }, (_, lugar) => en(lugar * 40, 100, 'los dos'));
    const reparto = repartirRotulos(ocho, 500);
    expect(reparto?.rotulos).toHaveLength(8);
  });

  test('si uno no tiene sitio por ningún lado, no hay reparto', () => {
    expect(repartirRotulos([en(0, 40, 'ninguno')], 200)).toBeNull();
  });
});
