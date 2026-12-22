import { describe, expect, it } from 'vitest';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { mesaDelAsignador as MESA, programa } from './instrumento.ts';
import type { Configuracion, Estado } from './motor.ts';
import { motor } from './motor.ts';

interface Final {
  readonly estado: Estado;
  readonly terminada: boolean;
}

const final = (configuracion: Configuracion): Final => ({
  estado: terminar(motor, motor.iniciar(configuracion)),
  terminada: true,
});

/** Lo que el lector lee como respuesta buena, y su explicación. Sin finales, los de la propia escena. */
function respuesta(id: string, ...otros: readonly Final[]) {
  const escena = MESA.escenarios.find((escenario) => escenario.id === id);
  const prediccion = escena?.prediccion;
  if (escena === undefined || prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
  const una = otros[0] ?? final(escena.configuracion);
  const leer = (correcta: number, explicacion: string) => ({
    opcion: prediccion.opciones[correcta],
    explicacion: explicacion.replaceAll('\u202F', '_'),
  });
  if (prediccion.segun === 'esta-historia') {
    return leer(prediccion.correcta([una]), prediccion.explicacion([una]));
  }
  if (prediccion.segun !== 'las-dos-historias' || escena.comparar === undefined) {
    throw new Error(`«${id}» pregunta de una manera que esta prueba no conoce`);
  }
  const otra = otros[1] ?? final(escena.comparar.configuracion);
  return leer(prediccion.correcta([una, otra]), prediccion.explicacion([una, otra]));
}

const con = (escrito: string, cambios: Partial<Configuracion> = {}): Final =>
  final({ politica: 'primero', funde: true, terreno: 512, programa: programa(escrito), ...cambios });

// Son funciones para que el motor solo trabaje dentro de una prueba, y no al cargar este archivo.
const cabe = (): Final => con('a=100');
const noCabe = (): Final => con('a=100 b=2000');

describe('las respuestas de cada escena', () => {
  it('con un bloque vivo entre medias quedan dos huecos', () => {
    const { opcion, explicacion } = respuesta('partir-y-fundir');
    expect(opcion).toBe('Dos');
    expect(explicacion).toContain('Hay 448 bytes libres, repartidos en 2.');
  });

  it.each([
    ['Uno', 'a=100 -a', true],
    ['Tres', 'a=100 b=100 -a -b', false],
    ['Cuatro', 'a=100 b=100 c=100 -a -b -c', false],
  ])('«%s», si acabara de otra manera', (opcion, escrito, funde) => {
    expect(respuesta('partir-y-fundir', con(escrito, { funde })).opcion).toBe(opcion);
  });

  it('la que no junta tiene tres huecos y en ninguno caben 200 bytes', () => {
    const { opcion, explicacion } = respuesta('sin-juntar');
    expect(opcion).toBe('Tres');
    expect(explicacion).toContain('Sin juntar quedan 3 huecos y 336 bytes libres');
    expect(explicacion).toContain('le sobran 128 bytes');
    expect(respuesta('sin-juntar', cabe(), cabe()).opcion).toBe('Uno');
  });

  it('el primer ajuste pierde con dos peticiones y el mejor, con tres', () => {
    const pocas = respuesta('donde-gana-el-mejor');
    const muchas = respuesta('donde-pierde-el-mejor');
    expect(pocas.opcion).toMatch(/primer/iu);
    expect(muchas.opcion).toMatch(/mejor/iu);
    expect(pocas.opcion).not.toBe(muchas.opcion);
  });

  it('distingue si se quedan sin sitio las dos, una o ninguna', () => {
    const de = (una: Final, otra: Final) => respuesta('donde-gana-el-mejor', una, otra).opcion;
    const leidas = [de(cabe(), cabe()), de(noCabe(), cabe()), de(cabe(), noCabe()), de(noCabe(), noCabe())];
    expect(new Set(leidas).size).toBe(4);
    expect(leidas).not.toContain(undefined);
  });
});

describe('cómo se escribe un programa', () => {
  it('con un igual se pide y con un guion se libera', () => {
    expect(programa('a=100 -a')).toEqual([
      { tipo: 'pedir', nombre: 'a', bytes: 100 },
      { tipo: 'liberar', nombre: 'a' },
    ]);
  });
});
