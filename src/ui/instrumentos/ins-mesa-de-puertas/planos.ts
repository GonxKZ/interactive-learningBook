import type { Tablero } from '#dominio/circuitos/red.ts';
import { cajonDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { componer } from './geometria.ts';
import type { Opciones, Plano } from './geometria.ts';

const planos = new WeakMap<Tablero, Map<string, Plano>>();

/** Tender los cables cuesta, y un tablero no cambia mientras no se construya nada en él: se tienden una vez. */
export function planoDe(tablero: Tablero, estado: Estado, opciones: Opciones): Plano {
  const clave = JSON.stringify(opciones);
  const suyos = planos.get(tablero) ?? new Map<string, Plano>();
  planos.set(tablero, suyos);
  const guardado = suyos.get(clave);
  if (guardado !== undefined) return guardado;
  const plano = componer(tablero, cajonDe(estado.cajas), opciones);
  suyos.set(clave, plano);
  return plano;
}
