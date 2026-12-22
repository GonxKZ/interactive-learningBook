/** Los errores como piezas, iguales en los motores de todas las etapas. */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type { ErrorDeL } from './errores.ts';
import { numeroDe, pieza } from './guion.ts';
import { decirPosicion } from './posicion.ts';

export const idsDeErrores = (errores: readonly ErrorDeL[]): readonly IdPieza[] =>
  errores.map((_, lugar) => `error-${lugar}`);

export function examinarError(errores: readonly ErrorDeL[], id: IdPieza): PiezaViva | null {
  const numero = numeroDe(id, 'error');
  const error = numero === null ? undefined : errores[numero];
  if (error === undefined) return null;
  const { mensaje, motivo, sugerencia, tramo } = error;
  return pieza({
    id,
    nombre: `Error en la ${decirPosicion(tramo.inicio)}`,
    valor: mensaje,
    explicacion: `${motivo} ${sugerencia}`,
  });
}
