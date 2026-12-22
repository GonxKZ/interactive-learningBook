import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  enUnByte,
  escribirSuma,
  falla,
  juzgar,
  LADO,
  MAYOR,
  papelCon,
  rayasDeLosFallos,
  VENTANA,
  ventanaEn,
} from './sumas.ts';

const byte = fc.integer({ min: 0, max: MAYOR });

describe('las sumas que caben en un byte', () => {
  test.prop([byte, byte])('son las que hace un byte de verdad', (a, b) => {
    const [guardada] = new Uint8Array([a + b]);
    expect(enUnByte(a, b)).toBe(guardada);
    expect(falla(a, b)).toBe(a + b > MAYOR);
    // Cuando falla, no es menor que uno: es menor que los dos.
    if (falla(a, b)) expect(enUnByte(a, b)).toBeLessThan(Math.min(a, b));
  });

  it('fallan 32 640 de las 65 536', () => {
    let fallos = 0;
    for (let a = 0; a < LADO; a += 1) for (let b = 0; b < LADO; b += 1) if (falla(a, b)) fallos += 1;
    expect(fallos).toBe(32_640);
  });

  test.prop([byte, byte])('la ventana no se sale de la tabla y enseña la suma que se lee', (a, b) => {
    const { x, y } = ventanaEn(a, b);
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
    expect(Math.max(x, y) + VENTANA).toBeLessThanOrEqual(LADO);
    expect(a).toBeGreaterThanOrEqual(x - 1);
    expect(a).toBeLessThanOrEqual(x + VENTANA + 1);
    expect(LADO - b).toBeGreaterThanOrEqual(y - 1);
    expect(LADO - b).toBeLessThanOrEqual(y + VENTANA + 1);
    expect(papelCon(a, b)).toContain(`M${x} ${y}`);
  });

  it('las rayas están en la mitad que falla', () => {
    const extremos = [...rayasDeLosFallos().matchAll(/M([\d.]+) 0L256 ([\d.]+)/gu)];
    expect(extremos.length).toBeGreaterThan(40);
    for (const [, x, y] of extremos) {
      expect(falla(Math.ceil(Number(x)), MAYOR)).toBe(true);
      expect(Number(x) + Number(y)).toBeCloseTo(LADO, 5);
    }
  });

  it('se leen con su cuenta', () => {
    expect(escribirSuma(200, 100)).toBe('200 + 100 = 44');
    expect(juzgar(200, 100)).toBe('Aquí falla: 300 no cabe en un byte, y se guarda 300 − 256.');
    expect(juzgar(12, 30)).toBe('Aquí acierta.');
  });
});
