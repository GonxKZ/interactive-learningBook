import { registrar } from '../../nucleo/motor.ts';
import type { Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import { motorDeTresColores } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDeTresColores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeTresColores,
  escenarios: escenas,
};

export default registrar(mesaDeTresColores);
