import type { Franja } from './maquina.ts';
import type { Configuracion } from './tipos.ts';

export interface Estado {
  readonly configuracion: Configuracion;
  /** Por qué llamada van todas las franjas, contando desde cero. */
  readonly llamada: number;
  readonly franjas: readonly Franja[];
}

export const todasAcabadas = ({ franjas }: Estado): boolean => franjas.every(({ terminada }) => terminada);

export const quedanLlamadas = ({ configuracion, llamada }: Estado): boolean =>
  llamada + 1 < configuracion.figuras.length;

export const haTerminado = (estado: Estado): boolean => todasAcabadas(estado) && !quedanLlamadas(estado);
