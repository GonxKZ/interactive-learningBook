/** `medidas.ts` lo escribe un programa. Aquí se mira que lo escrito tenga sentido como tejado. */
import { describe, expect, it } from 'vitest';
import { ALCANZA, NORMAL, TEJADOS } from './medidas.ts';

describe('las medidas del tejado', () => {
  it('son de la tarjeta de la máquina del libro', () => {
    expect(TEJADOS.gpu).toBe('NVIDIA GeForce RTX 4070 Laptop GPU');
  });

  it('cada memoria da más datos por segundo que la que tiene debajo', () => {
    expect(TEJADOS.l1[8]).toBeGreaterThan(TEJADOS.l1[4]);
    expect(TEJADOS.l1[4]).toBeGreaterThan(TEJADOS.l2);
    expect(TEJADOS.l2 * (NORMAL.mhz / 1000)).toBeGreaterThan(NORMAL.memoria);
  });

  it('con fma salen casi el doble de cuentas que con sumas, y con double, muchas menos que con float', () => {
    const { float, double } = TEJADOS.unidades;
    for (const { suma, fma } of [float, double]) {
      expect(fma / suma).toBeGreaterThan(1.9);
      expect(fma / suma).toBeLessThanOrEqual(2);
      expect(suma).toBeGreaterThan(0);
    }
    expect(float.fma / double.fma).toBeGreaterThan(60);
  });

  it('ningún programa pasa de su techo', () => {
    for (const alcanza of Object.values(ALCANZA)) {
      expect(alcanza).toBeGreaterThan(0);
      expect(alcanza).toBeLessThanOrEqual(1);
    }
  });
});
