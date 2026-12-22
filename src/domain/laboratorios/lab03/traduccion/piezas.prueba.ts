import { describe, expect, it } from 'vitest';
import { mesaDeTraduccion } from './mesa.ts';

const { motor, escenarios } = mesaDeTraduccion;

describe('las piezas de la mesa', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))(
    'en «%s», cada bit de las tablas se llama de una manera distinta',
    (_, { configuracion }) => {
      const estado = motor.iniciar(configuracion);
      const bits = motor
        .piezas(estado)
        .filter((id) => id.startsWith('tabla-'))
        .flatMap((tabla) => motor.examinar(estado, tabla)?.partes ?? [])
        .flatMap((linea) => motor.examinar(estado, linea)?.partes ?? [])
        .map((bit) => motor.examinar(estado, bit)?.nombre);
      expect(bits.length).toBeGreaterThan(0);
      expect(new Set(bits).size).toBe(bits.length);
    },
  );
});
