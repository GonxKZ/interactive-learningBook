import { registrar, type Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDeIntercalar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeIntercalar);
