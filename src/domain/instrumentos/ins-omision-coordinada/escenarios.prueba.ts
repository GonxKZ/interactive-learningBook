import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otro servidor en alguno de los lados. */
function contesta(id: string, una: Partial<Configuracion> = {}, otra: Partial<Configuracion> = {}) {
  const original = escenarios.find((escena) => escena.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: { ...original.configuracion, ...una },
    comparar: { ...original.comparar, configuracion: { ...original.comparar.configuracion, ...otra } },
  };
  const respuesta = responder(motor, cambiada, {
    claveDe: ({ peticiones }) => String(peticiones.length),
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

const SIN_PARADA = { parada: 0 } as const;

describe('una parada', () => {
  it('solo la nota el que pide a su hora', () => {
    const { opcion, explicacion } = contesta('una-parada');
    expect(opcion).toBe('Menos de 5 ms con el que espera, y más con el otro');
    expect(explicacion).toContain('Con el que espera son 2 ms, y con el otro, 58.');
    expect(explicacion).toContain('y 7 de las que tocaban no llegan a salir');
  });

  it('las otras respuestas salen con otros servidores', () => {
    expect(contesta('una-parada', SIN_PARADA, SIN_PARADA).opcion).toBe('Menos de 5 ms con los dos');
    expect(contesta('una-parada', { servicio: 6 }).opcion).toBe('Más de 5 ms con los dos');
    expect(contesta('una-parada', { servicio: 6 }, SIN_PARADA).opcion).toBe(
      'Más de 5 ms con el que espera, y menos con el otro',
    );
  });
});

describe('contar desde la hora que tocaba', () => {
  it('no cambia ninguna medida', () => {
    const { opcion, explicacion } = contesta('desde-su-hora');
    expect(opcion).toBe('En ninguna');
    expect(explicacion).toMatch(/^En ninguna\. El servidor/u);
  });

  it('las otras respuestas salen si cambia el servidor', () => {
    expect(contesta('desde-su-hora', {}, SIN_PARADA).opcion).toBe('En algunas');
    expect(contesta('desde-su-hora', {}, { servicio: 3 }).opcion).toBe('En todas');
  });
});

describe('sin dar abasto', () => {
  it('el que espera no se entera', () => {
    const { opcion, explicacion } = contesta('no-da-abasto');
    expect(opcion).toBe('Menos de 50 ms la del que espera, y más la del otro');
    expect(explicacion).toContain('La del que espera, 12 ms');
    expect(explicacion).toContain('La del otro, 70,');
    expect(explicacion).toContain('ha hecho 25 en vez de 30');
  });
});
