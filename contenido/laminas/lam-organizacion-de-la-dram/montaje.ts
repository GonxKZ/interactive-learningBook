/** La memoria DRAM, de la placa a la celda, en reposo y en cada paso de sus recorridos. */
import type { EstadoDelPaso, SinCambio } from '#dominio/montaje/contrato.ts';
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import { CASOS, estadoEn } from './casos.ts';
import lamina from './lamina.ts';
import { dram, enReposo } from './solidos.ts';
import type { EstadoDeDram } from './solidos.ts';

export const REPOSO = enReposo();
export const montaje = dram;

export const estadoDelPaso = ((recorrido, paso) => {
  if (recorrido === 'bajar') {
    suNumero(pasosDe(lamina, recorrido), paso);
    return REPOSO;
  }
  const caso = suRecorrido(CASOS, recorrido);
  return estadoEn(caso, suNumero(CASOS[caso], paso));
}) satisfies EstadoDelPaso<EstadoDeDram>;

export const SIN_CAMBIO: SinCambio = {
  bajar:
    'Se va de una pieza a otra que está dentro. Lo que cambia es el tamaño de lo que se mira, y la memoria está quieta.',
};
