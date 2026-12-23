import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios, POR_DELANTE, REVUELTAS } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otras claves en cada lado. */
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
    claveDe: ({ casillas, movidas }) => `${casillas.join()},${movidas}`,
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

const sin = (claves: readonly number[]): Configuracion => ({ huecos: false, claves });
const con = (claves: readonly number[]): Configuracion => ({ huecos: true, claves });
const EN_ORDEN = POR_DELANTE.toReversed();

describe('siempre por delante', () => {
  it('con huecos se mueve algo más de la mitad', () => {
    const { opcion, explicacion } = contesta('siempre-delante');
    expect(opcion).toBe('Entre 35 y 75');
    expect(explicacion).toContain('Sin huecos son 136');
    expect(explicacion).toContain('Con huecos son 77');
  });

  it('las otras respuestas salen con otras claves', () => {
    expect(contesta('siempre-delante', [sin(EN_ORDEN), con(EN_ORDEN)]).opcion).toBe('Más de 75');
    expect(contesta('siempre-delante', [sin(POR_DELANTE), con([1, 2])]).opcion).toBe('Menos de 35');
  });
});

describe('las mismas, revueltas', () => {
  it('casi lo mismo', () => {
    const { opcion, explicacion } = contesta('revueltas');
    expect(opcion).toBe('Casi los mismos los dos');
    expect(explicacion).toContain('Son 74 y 72.');
  });

  it('por delante ganan los huecos, y por detrás, el array seguido', () => {
    expect(contesta('revueltas', [sin(POR_DELANTE), con(POR_DELANTE)]).opcion).toBe('El que deja huecos');
    expect(contesta('revueltas', [sin(EN_ORDEN), con(EN_ORDEN)]).opcion).toBe('El que no los deja');
  });

  it('son las mismas claves', () => {
    expect(REVUELTAS.toSorted((una, otra) => una - otra)).toEqual(EN_ORDEN);
  });
});
