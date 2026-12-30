import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

function escena(id: string): Escena {
  const encontrada = escenarios.find((otra) => otra.id === id);
  if (encontrada === undefined) throw new Error(`No existe la escena ${id}`);
  return encontrada;
}

/** Lo que contesta la escena, o lo que contestaría si se le cambiara la configuración. */
function contesta(id: string, cambios: Partial<Configuracion> = {}): { opcion: string; explicacion: string } {
  const original = escena(id);
  const cambiada: Escena = {
    ...original,
    horizonte: 200,
    configuracion: { ...original.configuracion, ...cambios },
  };
  const respuesta = responder(motor, cambiada, { claveDe: (estado) => JSON.stringify(estado), maximo: 1000 });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

describe('de dónde salen veinticuatro', () => {
  it('cuatro son del invitado y veinte del hipervisor', () => {
    const { opcion, explicacion } = contesta('veinticuatro');
    expect(opcion).toBe('Cuatro');
    expect(explicacion).toContain('Son 4 de 24, una por cada nivel. Las otras 20 son del hipervisor');
    expect(explicacion).toContain('traducir 5 direcciones');
  });

  it('contesta otra cosa con otros niveles', () => {
    expect(contesta('veinticuatro', { invitado: 5 }).opcion).toBe('Cinco');
    // Con un nivel a cada lado son una del invitado y dos del hipervisor; sin hipervisor, todas del invitado.
    expect(contesta('veinticuatro', { invitado: 1, anfitrion: 1 }).explicacion).toContain('Son 1 de 3');
  });
});

describe('la página de al lado', () => {
  it('cuesta cinco si se recuerdan las dos cosas', () => {
    const { opcion, explicacion } = contesta('la-pagina-de-al-lado');
    expect(opcion).toBe('Cinco');
    expect(explicacion).toContain('Cuesta 5.');
  });

  it('cuesta ocho o más si falta una', () => {
    expect(contesta('la-pagina-de-al-lado', { guarda: { fisicas: true, tablas: false } }).opcion).toBe(
      'Ocho o más',
    );
  });
});

describe('las páginas enormes', () => {
  it('ahorran nueve lecturas', () => {
    const { opcion, explicacion } = contesta('paginas-enormes-en-los-dos');
    expect(opcion).toBe('Nueve o más');
    expect(explicacion).toContain('Se pasa de 24 a 15, 9 menos.');
  });

  it('ahorran menos si solo las usa uno', () => {
    expect(contesta('paginas-enormes-en-los-dos', { invitado: 4 }).opcion).toBe('Entre tres y ocho');
    expect(contesta('paginas-enormes-en-los-dos', { invitado: 4, anfitrion: 4 }).opcion).toBe('Dos');
  });
});
