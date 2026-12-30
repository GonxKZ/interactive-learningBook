/** La memoria DRAM, de la placa a la celda, en reposo y en cada paso de sus recorridos. */
import type { EstadoDelPaso, LaLuzEs, SinCambio } from '#dominio/montaje/contrato.ts';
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

/** Aquí la luz es una tensión: cuánto se ha acercado al 1 lo que partía de la mitad. Lo que baja hacia el 0 no se enciende. */
export const LA_LUZ_ES: LaLuzEs = {
  'linea-de-bit': 'Cuánto ha subido la tensión de ese cable desde la mitad.',
  amplificador: 'Hasta dónde ha empujado su línea de bit, si el dato era un 1.',
  'bufer-de-fila': 'Lo mismo, visto desde el banco: los amplificadores de toda la fila.',
  'descodificador-de-columnas': 'Que esa línea global lleva un 1.',
  'patas-de-datos': 'Que ese chip tiene un dato en sus patas.',
  'canal/datos': 'Que por esa pista va un dato.',
};

export const SIN_CAMBIO: SinCambio = {
  bajar:
    'Se va de una pieza a otra que está dentro. Lo que cambia es el tamaño de lo que se mira, y la memoria está quieta.',
  'leer-con-el-banco-cerrado/6':
    'Es el mismo instante que el paso anterior, visto desde el otro lado. Lo que ha perdido el condensador es lo que ha ganado el cable.',
};
