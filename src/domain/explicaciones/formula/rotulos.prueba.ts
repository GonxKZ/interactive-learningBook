import { describe, expect, test } from 'vitest';
import { repartirRotulos } from './rotulos.ts';

const en = (x: number, ancho: number, lados: 'abajo' | 'arriba' | 'los dos' | 'ninguno' = 'los dos') => ({
  x,
  ancho,
  abajo: lados === 'abajo' || lados === 'los dos',
  arriba: lados === 'arriba' || lados === 'los dos',
});
const abajo = (izquierda: number, renglon: number) => ({ izquierda, abajo: true, renglon });
const arriba = (izquierda: number, renglon: number) => ({ izquierda, abajo: false, renglon });

describe('repartirRotulos', () => {
  test('si caben debajo en un renglón, ninguno sube y cada uno empieza en su línea', () => {
    expect(repartirRotulos([en(0, 40), en(50, 40), en(100, 40)], 200)).toEqual({
      rotulos: [abajo(0, 0), abajo(50, 0), abajo(100, 0)],
      abajo: 1,
      arriba: 0,
    });
  });

  test('entre un nombre y la línea del siguiente se dejan diez', () => {
    expect(repartirRotulos([en(0, 40, 'abajo'), en(50, 50, 'abajo')], 100)?.abajo).toBe(1);
    expect(repartirRotulos([en(0, 41, 'abajo'), en(50, 50, 'abajo')], 100)?.abajo).toBe(2);
  });

  test('si hacia la derecha pisa al siguiente, sigue hacia la izquierda y acaba en su línea', () => {
    expect(repartirRotulos([en(100, 80), en(150, 80)], 300)).toEqual({
      rotulos: [abajo(20, 0), abajo(150, 0)],
      abajo: 1,
      arriba: 0,
    });
  });

  test('sin sitio a los lados usa otro renglón, y la línea del de lejos no cruza al de cerca', () => {
    expect(repartirRotulos([en(0, 80, 'abajo'), en(50, 80, 'abajo')], 130)).toEqual({
      rotulos: [abajo(0, 1), abajo(50, 0)],
      abajo: 2,
      arriba: 0,
    });
  });

  test('un nombre que acaba en su línea no empieza pegado a la de otro, porque parecería suyo', () => {
    // El segundo cabría entre las dos líneas, a doce de la primera.
    const reparto = repartirRotulos([en(100, 80, 'abajo'), en(200, 88, 'abajo'), en(215, 80, 'abajo')], 300);
    expect(reparto?.abajo).toBe(2);
    expect(
      repartirRotulos([en(100, 80, 'abajo'), en(200, 76, 'abajo'), en(215, 80, 'abajo')], 300)?.abajo,
    ).toBe(1);
  });

  test('el que se saldría por un borde se corre lo justo', () => {
    expect(repartirRotulos([en(180, 90)], 200)?.rotulos).toEqual([abajo(110, 0)]);
    expect(repartirRotulos([en(60, 150)], 200)?.rotulos).toEqual([abajo(50, 0)]);
  });

  test('el que solo tiene sitio encima, encima', () => {
    expect(repartirRotulos([en(0, 80, 'abajo'), en(50, 80, 'arriba')], 200)).toEqual({
      rotulos: [abajo(0, 0), arriba(50, 0)],
      abajo: 1,
      arriba: 1,
    });
  });

  test('sin nombres no hay renglones, y si uno no tiene sitio por ningún lado no hay reparto', () => {
    expect(repartirRotulos([], 200)).toEqual({ rotulos: [], abajo: 0, arriba: 0 });
    expect(repartirRotulos([en(0, 40, 'ninguno')], 200)).toBeNull();
  });

  test('muchos nombres larguísimos en el mismo punto se dejan estar, y pronto', () => {
    const iguales = Array.from({ length: 9 }, (_, lugar) => en(100 + lugar, 200));
    expect(repartirRotulos(iguales, 210)).toBeNull();
  });
});
