import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otros números en cada lado. */
function contesta(id: string, otras?: readonly [Configuracion, Configuracion]) {
  const original = escenarios.find((una) => una.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const [una, otra] = otras ?? [original.configuracion, original.comparar.configuracion];
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: una,
    comparar: { ...original.comparar, configuracion: otra },
  };
  const respuesta = responder(motor, cambiada, {
    claveDe: ({ numeros, x, hechas }) => `${numeros.join()},${x},${hechas}`,
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

const arbol = (numeros: readonly number[], x: number): Configuracion => ({ forma: 'arbol', numeros, x });

describe('el siguiente del 4', () => {
  it('son tres árboles y diez casillas', () => {
    const { opcion, explicacion } = contesta('el-siguiente');
    expect(opcion).toBe('Dos o tres');
    expect(explicacion).toContain('Son 10 casillas y 3 árboles.');
  });

  it('con otro número basta con uno', () => {
    const array: Configuracion = { forma: 'array', numeros: [9], x: 4 };
    expect(contesta('el-siguiente', [array, arbol([9], 4)]).opcion).toBe('Uno');
  });
});

describe('en su grupo o en otro', () => {
  it('pasan por los mismos', () => {
    const { opcion, explicacion } = contesta('en-su-grupo-o-en-otro');
    expect(opcion).toBe('Las dos por los mismos');
    expect(explicacion).toContain('Son 3 árboles y 3 árboles.');
  });

  it('con otros números gana uno o el otro', () => {
    expect(contesta('en-su-grupo-o-en-otro', [arbol([1, 9, 11], 9), arbol([1], 9)]).opcion).toBe('La del 9');
    expect(contesta('en-su-grupo-o-en-otro', [arbol([1], 9), arbol([1, 9, 11], 9)]).opcion).toBe('La del 11');
  });
});
