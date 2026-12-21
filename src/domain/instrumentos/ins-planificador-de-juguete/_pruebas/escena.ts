import type { Configuracion, Estado } from '../planificador.ts';
import { mesaDelPlanificador } from '../instrumento.ts';

const { motor, escenarios } = mesaDelPlanificador;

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
