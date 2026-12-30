import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otra configuración en las dos historias. */
function contesta(id: string, una: Partial<Configuracion> = {}, otra: Partial<Configuracion> = {}) {
  const original = escenarios.find((escena) => escena.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: { ...original.configuracion, ...una },
    comparar: { ...original.comparar, configuracion: { ...original.comparar.configuracion, ...otra } },
  };
  const respuesta = responder(motor, cambiada, {
    claveDe: (estado) => JSON.stringify(estado),
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

describe('ponerse de acuerdo', () => {
  it('con dieciséis rinde menos que con ocho', () => {
    const { opcion, explicacion } = contesta('ponerse-de-acuerdo');
    expect(opcion).toBe('Rinde menos');
    expect(explicacion).toContain('Con ocho rinde como 3,24, y con dieciséis, como 2,44.');
    expect(explicacion).toContain('El primero pasa de 5,93 a 9,14.');
  });

  it('si costara menos rendiría más, o lo mismo', () => {
    expect(contesta('ponerse-de-acuerdo', {}, { kappa: 1 }).opcion).toBe('Rinde más');
    expect(contesta('ponerse-de-acuerdo', {}, { sigma: 1000, kappa: 0 }).opcion).toBe('Rinde lo mismo');
  });
});

describe('el mismo tiempo', () => {
  it('hace más del doble', () => {
    const { opcion, explicacion } = contesta('el-mismo-tiempo');
    expect(opcion).toBe('Más del doble');
    expect(explicacion).toContain('La primera rinde como 6,4 y la segunda como 14,5.');
  });

  it('las otras respuestas salen con otra parte en serie', () => {
    expect(contesta('el-mismo-tiempo', { sigma: 0 }, { sigma: 0 }).opcion).toBe('El mismo');
    expect(contesta('el-mismo-tiempo', { sigma: 20 }, { sigma: 20 }).opcion).toBe('Más, sin llegar al doble');
  });
});

describe('cuatro puntos', () => {
  it('bastan para saber lo que pasa con ocho hilos', () => {
    expect(contesta('cuatro-puntos').opcion).toBe('Se aparta menos de 0,2');
  });

  it('una curva peor promete de más o de menos', () => {
    expect(contesta('cuatro-puntos', { kappa: 0 }).opcion).toBe('Promete mucho más de lo medido');
    expect(contesta('cuatro-puntos', { kappa: 200 }).opcion).toBe('Promete mucho menos');
  });
});
