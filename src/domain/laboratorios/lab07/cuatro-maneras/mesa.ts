import { registrar } from '../../nucleo/motor.ts';
import type { Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import { motorDeCuatroManeras } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDeCuatroManeras: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeCuatroManeras,
  escenarios: escenas,
};

export default registrar(mesaDeCuatroManeras);
