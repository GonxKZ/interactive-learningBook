import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import type { Accion, Configuracion, Estado, Suceso } from './modelo.ts';
import { motorDeCategorias } from './motor.ts';

export const mesaDeCategorias: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeCategorias,
  escenarios: escenas,
};

export default registrar(mesaDeCategorias);
