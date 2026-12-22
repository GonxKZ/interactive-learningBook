import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { cuentasDe, disponible, ocupada } from './cuentas.ts';
import type { Maquina } from './cuentas.ts';

const maquina: fc.Arbitrary<Maquina> = fc
  .record({
    cache: fc.nat(500),
    propia: fc.nat(20),
    tablas: fc.array(fc.array(fc.integer({ min: 1, max: 12 }), { minLength: 1, maxLength: 10 }), {
      minLength: 1,
      maxLength: 6,
    }),
  })
  .map(({ cache, propia, tablas }) => ({
    total: 10_000,
    sistema: 100,
    cache,
    propia,
    procesos: tablas.map((trozos, n) => ({ n: n + 1, trozos: [...new Set(trozos)] })),
  }));

describe('lo que se cumple con cualquier reparto', () => {
  test.prop([maquina])('las proporcionales de todos suman la memoria ocupada', (una) => {
    const suma = una.procesos.reduce((total, { n }) => total + (cuentasDe(una, n)?.proporcional ?? 0), 0);
    expect(suma).toBeCloseTo(ocupada(una), 6);
  });

  test.prop([maquina])('única ≤ proporcional ≤ residente', (una) => {
    for (const { n } of una.procesos) {
      const { residente = 0, proporcional = 0, unica = 0 } = cuentasDe(una, n) ?? {};
      expect(unica).toBeLessThanOrEqual(proporcional + 1e-9);
      expect(proporcional).toBeLessThanOrEqual(residente + 1e-9);
    }
  });

  test.prop([maquina])('quitar un proceso deja disponible justo su memoria única', (una) => {
    for (const { n } of una.procesos) {
      const sinEl = { ...una, procesos: una.procesos.filter((otro) => otro.n !== n) };
      expect(disponible(sinEl) - disponible(una)).toBe(cuentasDe(una, n)?.unica);
    }
  });
});
