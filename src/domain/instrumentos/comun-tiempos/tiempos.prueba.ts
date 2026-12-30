import { describe, expect, it } from 'vitest';
import { ejeDe, enTiempo } from './tiempos.ts';

describe('un tiempo', () => {
  it.each([
    [0, '0 µs'],
    [0.000_102_4, '0,102 µs'],
    [0.0118, '11,8 µs'],
    [0.999_4, '999 µs'],
    [0.999_7, '1 ms'],
    [23.615, '23,6 ms'],
    [999.4, '999 ms'],
    [999.7, '1 s'],
    [1198.1, '1,2 s'],
  ])('%s ms se escribe %s', (ms, escrito) => {
    expect(enTiempo(ms)).toBe(escrito);
  });
});

describe('un eje', () => {
  it.each([
    [0.098, 'µs', [0, 0.02, 0.04], ['0', '20', '40']],
    [180, 'ms', [0, 50, 150], ['0', '50', '150']],
    [2043, 's', [0, 500, 2000], ['0', '0,5', '2']],
  ])('el que llega a %s ms va en %s', (hasta, unidad, numeros, escritos) => {
    const eje = ejeDe(hasta);
    expect(eje.unidad).toBe(unidad);
    expect(numeros.map((ms) => eje.escribir(ms))).toEqual(escritos);
  });

  it('una resta con decimales no deja un número larguísimo', () => {
    expect(ejeDe(0.098).escribir(0.02 + 0.04)).toBe('60');
  });
});
