import { describe, expect, it } from 'vitest';
import { mesaDeTraduccion } from './mesa.ts';

const { motor, escenarios } = mesaDeTraduccion;

describe('las piezas de la mesa', () => {
  it.each(
    escenarios
      .filter(({ configuracion }) => configuracion.tablasPorDentro)
      .map((escena) => [escena.id, escena] as const),
  )('en «%s», cada bit de las tablas se llama de una manera distinta', (_, { configuracion }) => {
    const estado = motor.iniciar(configuracion);
    const bits = motor
      .piezas(estado)
      .filter((id) => id.startsWith('tabla-'))
      .flatMap((tabla) => motor.examinar(estado, tabla)?.partes ?? [])
      .flatMap((linea) => motor.examinar(estado, linea)?.partes ?? [])
      .map((bit) => motor.examinar(estado, bit)?.nombre);
    expect(bits.length).toBeGreaterThan(0);
    expect(new Set(bits).size).toBe(bits.length);
  });

  it('el bit D de una línea no dice que nadie haya escrito, si se ha escrito por la de otro proceso', () => {
    const escena = escenarios.find(({ id }) => id === 'compartir-un-marco');
    if (escena === undefined) throw new Error('falta la escena');
    let estado = motor.iniciar(escena.configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
    }
    const deB = motor.examinar(estado, 'tabla-1007/linea-2/bit-d');
    expect(estado.hechos.at(-1)?.contenido).toBe('adiós');
    expect(deB?.explicacion).toMatch(/no se entera de lo que se escribe por otra línea/iu);
    expect(deB?.explicacion).not.toMatch(/nadie ha escrito/iu);
  });
});
