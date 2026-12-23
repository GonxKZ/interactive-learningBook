import type { Configuracion, Estado } from '../simulacion.ts';
import { mesaDePlanificabilidad } from '../instrumento.ts';

const { motor, escenarios } = mesaDePlanificabilidad;

interface Contestacion {
  readonly opcion: string | undefined;
  readonly explicacion: string;
}

/** Los estados de las dos historias de una escena, o de la única que tiene, si nadie toca nada. */
export function estadosDeEscena(
  id: string,
  con: (configuracion: Configuracion) => Configuracion = (igual) => igual,
): readonly [readonly Estado[], readonly Estado[]] {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  const recorrer = (configuracion: Configuracion): readonly Estado[] => {
    const estados = [motor.iniciar(con(configuracion))];
    for (let paso = 0; paso < escena.horizonte; paso += 1) {
      const ultimo = estados.at(-1);
      const accion = ultimo === undefined ? null : motor.siguiente(ultimo);
      if (ultimo === undefined || accion === null) break;
      estados.push(motor.reducir(ultimo, accion).estado);
    }
    return estados;
  };
  return [recorrer(escena.configuracion), recorrer(escena.comparar?.configuracion ?? escena.configuracion)];
}

/** Lo que contesta la escena a su pregunta si las dos historias acaban en esos estados. */
export function contestar(id: string, una: Estado | undefined, otra: Estado | undefined): Contestacion {
  const prediccion = escenarios.find((escena) => escena.id === id)?.prediccion;
  if (prediccion === undefined || una === undefined || otra === undefined) {
    throw new Error(`la escena «${id}» no pregunta nada`);
  }
  const [primera, segunda] = [una, otra].map((estado) => ({ estado, terminada: false }));
  if (primera === undefined || segunda === undefined) throw new Error('faltan finales');
  const leer = (numero: number, explicacion: string): Contestacion => ({
    opcion: prediccion.opciones[numero],
    explicacion,
  });
  switch (prediccion.segun) {
    case 'esta-historia':
      return leer(prediccion.correcta([primera]), prediccion.explicacion([primera]));
    case 'las-dos-historias':
      return leer(prediccion.correcta([primera, segunda]), prediccion.explicacion([primera, segunda]));
    case 'todas-las-historias':
      throw new Error('ninguna escena mira todas las historias');
  }
}
