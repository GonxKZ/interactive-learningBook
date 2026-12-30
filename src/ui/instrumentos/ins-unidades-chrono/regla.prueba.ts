import { describe, expect, it } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-unidades-chrono/estado.ts';
import { dondeCae, rayasDe, saltoDe } from './regla.ts';

const MENOS: Configuracion = { cuenta: -1500, de: 'ms', a: 's' };
const JUSTO: Configuracion = { cuenta: 2000, de: 'ms', a: 's' };

describe('la regla', () => {
  it('enseña una raya por debajo y dos por encima', () => {
    expect(rayasDe(MENOS)).toEqual([-3, -2, -1, 0]);
    expect(rayasDe(JUSTO)).toEqual([1, 2, 3, 4]);
  });

  it('pone el tiempo donde cae', () => {
    expect(dondeCae(MENOS)).toBe(0.5);
    expect(dondeCae(JUSTO)).toBeCloseTo(1 / 3);
  });
});

describe('el salto', () => {
  it('va de donde cae a la raya que toca', () => {
    expect(saltoDe('floor', MENOS)).toMatchObject({ hacia: 'abajo' });
    expect(saltoDe('floor', MENOS)?.desde).toBeCloseTo(1 / 3);
    expect(saltoDe('floor', MENOS)?.largo).toBeCloseTo(1 / 6);
    expect(saltoDe('cast', MENOS)).toMatchObject({ desde: 0.5, hacia: 'arriba' });
  });

  it('se queda en su sitio con decimales, o si ya está en una raya', () => {
    expect(saltoDe('decimales', MENOS)).toEqual({ desde: 0.5, largo: 0, hacia: 'aqui' });
    expect(saltoDe('ceil', JUSTO)).toMatchObject({ largo: 0, hacia: 'aqui' });
  });

  it('no hay ninguno si no compila', () => {
    expect(saltoDe('sola', JUSTO)).toBeNull();
  });
});
