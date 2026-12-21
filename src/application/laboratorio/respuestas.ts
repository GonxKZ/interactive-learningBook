/**
 * La respuesta de la predicción de una escena, la misma en el sitio, al construir y en las pruebas: las
 * tres miran con el mismo límite de estados y comparan los estados con la misma clave.
 */
import { buscarRespuesta, responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Limites, Respuesta } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { claveDe } from './datos.ts';
import { MAXIMO_DE_ESTADOS } from './limites.ts';

/** Con qué se buscan las historias de cualquier escena. */
export const LIMITES: Limites<unknown> = { claveDe, maximo: MAXIMO_DE_ESTADOS };

/** La respuesta de la predicción de `escenario`, o por qué no la tiene; `null` si no pregunta nada. */
export function responderEscena<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
): Respuesta<Estado, Accion> | null {
  return responder(motor, escenario, LIMITES);
}

/** Lo mismo, deteniéndose después de cada estado mirado, para repartirlo en ratos cortos en el navegador. */
export function buscarRespuestaDeEscena<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
): Generator<number, Respuesta<Estado, Accion> | null> {
  return buscarRespuesta(motor, escenario, LIMITES);
}
