import { describe, expect, it } from 'vitest';
import { mesaDelAsignador as MESA, programa } from './instrumento.ts';
import type { Configuracion, Estado } from './motor.ts';
import { motor } from './motor.ts';

interface Final {
  readonly estado: Estado;
  readonly terminada: boolean;
}

function final(configuracion: Configuracion): Final {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return { estado, terminada: true };
}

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

const CABE = con('a=100');
const NO_CABE = con('a=100 b=2000');

describe('las respuestas de cada escena', () => {
  it('juntando vecinos queda un solo hueco', () => {
    const { opcion, explicacion } = respuesta('partir-y-fundir');
    expect(opcion).toBe('Uno');
    expect(explicacion).toContain('un solo hueco, de 496 bytes');
  });

  it('sin juntarlos quedarían cuatro o cinco', () => {
    const sueltos = respuesta('partir-y-fundir', con('a=100 b=100 c=100 -a -b -c', { funde: false }));
    expect(sueltos.opcion).toBe('Cuatro');
    expect(sueltos.explicacion).toContain('4 huecos');
    const cinco = con('a=60 b=60 c=60 d=60 -a -b -c -d', { funde: false });
    expect(respuesta('partir-y-fundir', cinco).opcion).toBe('Cinco');
  });

  it('la que no junta se queda sin sitio para 200 bytes', () => {
    const { opcion, explicacion } = respuesta('sin-juntar');
    expect(opcion).toBe('No');
    expect(explicacion).toContain('Sin juntar quedan 3 huecos y 336 bytes libres');
    expect(explicacion).toContain('le sobran 128 bytes');
    expect(respuesta('sin-juntar', NO_CABE, CABE).opcion).toBe('Sí');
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
    const leidas = [de(CABE, CABE), de(NO_CABE, CABE), de(CABE, NO_CABE), de(NO_CABE, NO_CABE)];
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
