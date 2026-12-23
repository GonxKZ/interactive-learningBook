/** Un árbol de van Emde Boas para los números del 0 al 15. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelArbolDeVanEmdeBoas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(mesaDelArbolDeVanEmdeBoas);
