import { describe, expect, it } from 'vitest';
import { sortear, sortearEntero } from './sorteo.ts';

describe('sortear', () => {
  it('da siempre lo mismo para la misma semilla y la misma clave', () => {
    expect(sortear(7, 's1-3')).toBe(sortear(7, 's1-3'));
  });

  it('cambia con la clave y con la semilla', () => {
    expect(sortear(7, 's1-3')).not.toBe(sortear(7, 's1-4'));
    expect(sortear(7, 's1-3')).not.toBe(sortear(8, 's1-3'));
  });

  it('no depende del orden en que se sortean otras claves', () => {
    const primero = sortear(1, 'b');
    sortear(1, 'a');
    expect(sortear(1, 'b')).toBe(primero);
  });

  it('distingue claves que solo cambian de orden', () => {
    expect(sortear(0, 'ab')).not.toBe(sortear(0, 'ba'));
  });
});

describe('sortearEntero', () => {
  it('respeta un intervalo de un solo valor', () => {
    expect(sortearEntero(3, 'plazo', 150, 150)).toBe(150);
  });

  it('cae dentro del intervalo cerrado', () => {
    const valores = Array.from({ length: 200 }, (_, n) => sortearEntero(5, `k${n}`, 150, 300));
    expect(Math.min(...valores)).toBeGreaterThanOrEqual(150);
    expect(Math.max(...valores)).toBeLessThanOrEqual(300);
    expect(valores.every((valor) => Number.isInteger(valor))).toBe(true);
  });

  it('llega a los dos extremos', () => {
    const valores = new Set(Array.from({ length: 400 }, (_, n) => sortearEntero(9, `k${n}`, 0, 3)));
    expect([...valores].sort()).toEqual([0, 1, 2, 3]);
  });

  it('rechaza un intervalo al revés', () => {
    expect(() => sortearEntero(1, 'x', 5, 4)).toThrow(RangeError);
  });
});
