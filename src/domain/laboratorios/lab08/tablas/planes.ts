/** Las operaciones de la mesa, planeadas enteras sobre la tabla tal como está. */
import { aplicarGrabados, crearGrabadora } from '../comun/grabadora.ts';
import { control } from './control.ts';
import type { Hecho, Manera, Paso, Resultado } from './hechos.ts';
import { listas } from './listas.ts';
import {
  CAPACIDAD_MAXIMA,
  CLAVE_DE_NODO,
  CLAVE_MAXIMA,
  clavesDe,
  direccionDeCasilla,
  maximoDe,
} from './modelo.ts';
import type { Cabecera, EstadoDeTabla, Estrategia, Operacion } from './modelo.ts';
import { sondeo } from './sondeo.ts';

const MANERAS: Readonly<Record<Estrategia, Manera>> = {
  listas,
  lineal: sondeo,
  'robin-hood': sondeo,
  control,
};

export interface Plan {
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

export type Motivo = 'clave-rara' | 'no-crece-mas';

export function motivoParaNoHacer(estado: EstadoDeTabla, { tipo, clave }: Operacion): Motivo | null {
  if (!Number.isInteger(clave) || clave < 0 || clave >= CLAVE_MAXIMA) return 'clave-rara';
  const { tabla, n } = estado.cabecera;
  if (tipo !== 'poner' || tabla.capacidad < CAPACIDAD_MAXIMA) return null;
  return n >= maximoDe(estado.forma, CAPACIDAD_MAXIMA) && !clavesDe(estado, tabla).includes(clave)
    ? 'no-crece-mas'
    : null;
}

export function planear(estado: EstadoDeTabla, { tipo, clave }: Operacion): Plan {
  const { forma } = estado;
  const g = crearGrabadora<Hecho, Cabecera>(estado);
  const manera = MANERAS[forma.estrategia];
  const resultado = ((): Resultado => {
    switch (tipo) {
      case 'buscar':
        return { tipo: manera.buscar(g, forma, clave) === null ? 'no-esta' : 'esta' };
      case 'poner':
        return { tipo: manera.poner(g, forma, clave) ? 'puesta' : 'ya-estaba' };
      case 'quitar':
        return { tipo: manera.quitar(g, forma, clave) ? 'quitada' : 'no-estaba' };
    }
  })();
  return { pasos: g.pasos(), resultado };
}

export const aplicarPaso = (estado: EstadoDeTabla, paso: Paso): EstadoDeTabla =>
  aplicarGrabados(estado, [paso]);

export const aplicarPlan = (estado: EstadoDeTabla, { pasos }: Plan): EstadoDeTabla =>
  aplicarGrabados(estado, pasos);

/** Dónde se encuentra una clave al buscarla: su casilla, la dirección de su nodo o `null`. */
export const dondeSeEncuentra = (estado: EstadoDeTabla, clave: number): number | null =>
  MANERAS[estado.forma.estrategia].buscar(crearGrabadora<Hecho, Cabecera>(estado), estado.forma, clave);

/** La dirección de memoria en la que está una clave, o `null` si no se encuentra. */
export function direccionDe(estado: EstadoDeTabla, clave: number): number | null {
  const lugar = dondeSeEncuentra(estado, clave);
  if (lugar === null) return null;
  return estado.forma.estrategia === 'listas'
    ? lugar + CLAVE_DE_NODO
    : direccionDeCasilla(estado.cabecera.tabla, lugar);
}
