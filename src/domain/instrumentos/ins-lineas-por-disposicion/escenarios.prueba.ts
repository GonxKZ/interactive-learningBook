import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Disposicion } from './disposicion.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otras dos maneras de guardar. */
function contesta(id: string, maneras?: readonly [Disposicion, Disposicion]) {
  const original = escenarios.find((otra) => otra.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const [una = original.configuracion.disposicion, otra = original.comparar.configuracion.disposicion] =
    maneras ?? [];
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: { ...original.configuracion, disposicion: una },
    comparar: {
      ...original.comparar,
      configuracion: { ...original.comparar.configuracion, disposicion: otra },
    },
  };
  const respuesta = responder(motor, cambiada, { claveDe: (estado) => JSON.stringify(estado), maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

describe('mover', () => {
  it('aparte se traen cuatro veces menos', () => {
    const { opcion, explicacion } = contesta('mover');
    expect(opcion).toBe('Cuatro veces menos');
    expect(explicacion).toContain('se traen 32 líneas y se usa el 25 %');
    expect(explicacion).toContain('son 8 y se usa el 100 %');
  });

  it('entre columnas y campos calientes no hay diferencia', () => {
    expect(contesta('mover', ['calientes', 'columnas']).opcion).toBe('Las mismas');
  });
});

describe('una suelta', () => {
  it('las columnas traen cuatro líneas y los campos juntos, una', () => {
    const { opcion, explicacion } = contesta('una-suelta');
    expect(opcion).toBe('Las columnas');
    expect(explicacion).toContain('En columnas, 4. Con los cuatro juntos, 1.');
  });

  it('depende de quién se compare', () => {
    expect(contesta('una-suelta', ['juntas', 'columnas']).opcion).toBe('La que tiene los cuatro juntos');
    expect(contesta('una-suelta', ['columnas', 'bloques']).opcion).toBe('Traen las mismas');
  });
});
