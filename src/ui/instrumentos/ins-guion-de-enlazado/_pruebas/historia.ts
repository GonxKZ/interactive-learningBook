import type { Configuracion, Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { DEL_CAPITULO } from '#dominio/instrumentos/ins-guion-de-enlazado/guiones.ts';
import { motor } from '#dominio/instrumentos/ins-guion-de-enlazado/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { viajes } from '../viajes.ts';

export interface Paso {
  readonly estado: Estado;
  /** Lo que ha viajado al llegar aquí. */
  readonly viajes: readonly Viaje[];
}

/** La historia entera, con lo que viaja en cada paso. */
export function historia(cambios: Partial<Configuracion> = {}): readonly Paso[] {
  let estado = motor.iniciar({ programa: 'caja', guion: DEL_CAPITULO, ...cambios });
  const pasos: Paso[] = [{ estado, viajes: [] }];
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, { tipo: 'avanzar' });
    ({ estado } = paso);
    pasos.push({ estado, viajes: viajes({ estado, sucesos: paso.sucesos }) });
  }
  return pasos;
}

/** El primer estado en esa fase. */
export function enFase(tipo: Estado['fase']['tipo'], cambios: Partial<Configuracion> = {}): Estado {
  const paso = historia(cambios).find(({ estado }) => estado.fase.tipo === tipo);
  if (paso === undefined) throw new Error(`la historia no pasa por «${tipo}»`);
  return paso.estado;
}
