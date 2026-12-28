import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría si la segunda ronda fuera otra. */
function contesta(id: string, otra: Partial<Configuracion> = {}) {
  const original = escenarios.find((escena) => escena.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    comparar: { ...original.comparar, configuracion: { ...original.comparar.configuracion, ...otra } },
  };
  const respuesta = responder(motor, cambiada, {
    claveDe: ({ hilos }) => JSON.stringify(hilos),
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

const hilos = (a: number, b: number): Pick<Configuracion, 'hilos'> => ({
  hilos: [
    { nombre: 'A', trozos: 4, dura: a },
    { nombre: 'B', trozos: 2, dura: b },
  ],
});

describe('B más rápida', () => {
  it('no se nota, y acelerar a A sí', () => {
    const { opcion, explicacion } = contesta('b-mas-rapida');
    expect(opcion).toBe('Nada');
    expect(explicacion).toContain('Pasa de 16 ms a 16.');
    expect(contesta('b-mas-rapida', hilos(3, 4)).opcion).toBe('Menos de un tercio');
    expect(contesta('b-mas-rapida', hilos(2, 4)).opcion).toBe('Un tercio o más');
  });
});

describe('perdonar', () => {
  it('acaba más tarde lo que suman las pausas', () => {
    const { opcion, explicacion } = contesta('perdonar');
    expect(opcion).toBe('Lo mismo que suman las pausas');
    expect(explicacion).toContain('en el ms 12, y la segunda, en el 16. Las pausas suman 4');
  });

  it('las otras respuestas salen con otras rondas', () => {
    expect(contesta('perdonar', { ...hilos(3, 4), perdon: null }).opcion).toBe('Nada');
    expect(contesta('perdonar', { perdon: null }).opcion).toBe('Algo, pero no lo que suman las pausas');
  });
});

describe('hasta dónde', () => {
  it('desde la mitad manda B', () => {
    const { opcion, explicacion } = contesta('hasta-donde');
    expect(opcion).toBe('Las dos a la vez');
    expect(explicacion).toContain('en el ms 8.');
  });

  it('si B también se acelera, vuelve a notarse', () => {
    expect(contesta('hasta-donde', hilos(1, 2)).opcion).toBe('La segunda');
    expect(contesta('hasta-donde', hilos(3, 4)).opcion).toBe('La primera');
    expect(contesta('hasta-donde', hilos(3, 4)).explicacion).toContain('y la segunda, en el 12.');
  });
});
