import { describe, expect, it } from 'vitest';
import type { Apunte } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import { enFajo } from './papeletas.ts';

const dan = (...valores: readonly (number | string)[]): readonly Apunte[] =>
  valores.map((uno) => ({
    parametro: 'x',
    ...(typeof uno === 'number' ? { valor: uno, sitio: null } : { valor: 0, sitio: uno }),
  }));

describe('el fajo de papeletas de un argumento', () => {
  it('si caben, se leen todas', () => {
    expect(enFajo(dan(2, 4, 1, 3))).toEqual({ cantos: 0, enteras: ['2', '4', '1', '3'] });
    expect(enFajo([])).toEqual({ cantos: 0, enteras: [] });
  });

  it('la que dice dónde se guarda lleva el sitio', () => {
    expect(enFajo(dan(1, 'v[1]'))).toEqual({ cantos: 0, enteras: ['1', 'v[1]'] });
  });

  it('si no, de las primeras se ve solo el canto', () => {
    expect(enFajo(dan(1, 2, 3, 4, 5, 6))).toEqual({ cantos: 2, enteras: ['3', '4', '5', '6'] });
    expect(enFajo(dan(1, 0.5, 0.33333, 0.25))).toEqual({ cantos: 3, enteras: ['0,25'] });
  });

  it('la última se lee siempre, por larga que sea, y los cantos no pasan de diez', () => {
    expect(enFajo(dan(-1234.5678)).enteras).toEqual(['-1234,5678']);
    expect(enFajo(dan(...Array.from({ length: 40 }, () => 7)))).toEqual({
      cantos: 10,
      enteras: ['7', '7', '7', '7'],
    });
  });
});
