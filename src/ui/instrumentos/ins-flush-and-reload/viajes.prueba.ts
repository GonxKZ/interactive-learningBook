import { describe, expect, it } from 'vitest';
import { mesaDeFlushReload } from '#dominio/instrumentos/ins-flush-and-reload/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-flush-and-reload/motor.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mesaDeFlushReload;
const alHacer = (...acciones: readonly Accion[]) => {
  let estado = motor.iniciar(escenarios[0].configuracion);
  let viajes: ReturnType<typeof viajesDe> = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    viajes = viajesDe(paso);
    ({ estado } = paso);
  }
  return viajes;
};

describe('lo que se mueve', () => {
  it('de la víctima no se sabe qué línea lee', () => {
    expect(alHacer({ tipo: 'preparar' }, { tipo: 'dejar-actuar' })).toEqual([
      { desde: 'victima', hacia: 'cache', que: '?' },
    ]);
  });

  it('de una línea solo sale lo que tarda', () => {
    const medir: Accion = { tipo: 'medir', linea: 11 };
    expect(alHacer({ tipo: 'preparar' }, { tipo: 'dejar-actuar' }, medir)).toEqual([
      { desde: 'linea/11', hacia: 'reloj', que: '280' },
    ]);
  });

  it('al empezar una ronda, y si algo no procede, no se mueve nada', () => {
    expect(alHacer({ tipo: 'preparar' })).toEqual([]);
    expect(alHacer({ tipo: 'medir', linea: 40 })).toEqual([]);
  });
});
