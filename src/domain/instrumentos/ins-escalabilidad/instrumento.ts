/** Sumar hilos de uno en uno y ver cuándo dejan de servir, con la ley universal o ajustada a unas medidas. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaEscalabilidad: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(mesaDeLaEscalabilidad);
