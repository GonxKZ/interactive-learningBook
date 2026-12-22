import { registrar } from '../../nucleo/motor.ts';
import type { Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import { motorDePrestamos } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDePrestamos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDePrestamos,
  escenarios: escenas,
};

export default registrar(mesaDePrestamos);
