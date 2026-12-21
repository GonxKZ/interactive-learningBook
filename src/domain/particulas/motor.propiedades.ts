import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { IdVersionP } from './modelo.ts';
import { crearMotorParticulas } from './motor.ts';

const VERSIONES_ARBITRARIAS = fc.constantFrom<IdVersionP>('P0', 'P1', 'P3', 'P6', 'P9', 'P10');

describe('propiedades del motor de partículas', () => {
  const motor = crearMotorParticulas();

  test.prop([
    fc.integer({ min: 1, max: 32 }),
    fc.integer({ min: 0, max: 50_000 }),
    VERSIONES_ARBITRARIAS,
    fc.integer({ min: 1, max: 5 }),
  ])(
    'todos los invariantes se cumplen en cualquier secuencia de pasos y versiones',
    (cuantas, semilla, version, pasos) => {
      let estado = motor.iniciar({ cuantas, semilla, version });
      for (let k = 0; k < pasos; k += 1) {
        for (const inv of motor.invariantes) expect(inv.seCumple(estado)).toBe(true);
        const transicion = motor.reducir(estado, { tipo: 'avanzar' });
        estado = transicion.estado;
        for (const suceso of transicion.sucesos) {
          expect(motor.narrar(suceso).texto.length).toBeGreaterThan(0);
        }
      }
      for (const inv of motor.invariantes) expect(inv.seCumple(estado)).toBe(true);
      // Toda partícula examinada existe y señala un padre válido.
      const p0 = motor.examinar(estado, 'particula-0');
      expect(p0).not.toBeNull();
      expect(p0?.padre).not.toBeNull();
    },
  );
});
