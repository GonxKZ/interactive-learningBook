import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import type { Accion, Configuracion, Estado, Suceso } from './modelo.ts';
import { motorDeDeclaraciones } from './motor.ts';

export const mesaDeDeclaraciones: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeDeclaraciones,
  escenarios: escenas,
};

export default registrar(mesaDeDeclaraciones);
