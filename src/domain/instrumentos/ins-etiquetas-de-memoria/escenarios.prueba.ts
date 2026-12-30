import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría si se le cambiara la configuración. */
function contesta(id: string, cambios: Partial<Configuracion> = {}): { opcion: string; explicacion: string } {
  const original = escenarios.find((otra) => otra.id === id);
  if (original === undefined) throw new Error(`No existe la escena ${id}`);
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: { ...original.configuracion, ...cambios },
  };
  const respuesta = responder(motor, cambiada, { claveDe: (estado) => JSON.stringify(estado), maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

describe('pasarse por poco', () => {
  it('solo avisa en el byte que cae en el grano siguiente', () => {
    const { opcion, explicacion } = contesta('pasarse-por-poco');
    expect(opcion).toBe('En uno');
    expect(explicacion).toContain('Avisa en 1 de 3.');
  });

  it.each([2, 40, 512])('sale lo mismo con la semilla %i', (semilla) => {
    expect(contesta('pasarse-por-poco', { semilla }).opcion).toBe('En uno');
  });

  it('avisa en los tres si el bloque llena sus granos', () => {
    const guion: readonly Accion[] = [
      { tipo: 'pedir', bytes: 16 },
      ...[24, 31].map((byte): Accion => ({ tipo: 'usar', puntero: 'A', byte })),
    ];
    expect(contesta('pasarse-por-poco', { guion }).opcion).toBe('En los tres');
    expect(contesta('pasarse-por-poco', { guion: guion.slice(0, 1) }).opcion).toBe('En ninguno');
  });
});

describe('el puntero viejo', () => {
  it('pasa alguna vez sin que nadie avise', () => {
    const { opcion, explicacion } = contesta('el-puntero-viejo');
    expect(opcion).toBe('En una');
    expect(explicacion).toContain('En 1. Hay 16 etiquetas');
  });

  it('con otras semillas sale otra cosa', () => {
    const salen = Array.from(
      { length: 40 },
      (_, semilla) => contesta('el-puntero-viejo', { semilla }).opcion,
    );
    expect(new Set(salen)).toEqual(new Set(['En ninguna', 'En una', 'En dos o más']));
  });
});
