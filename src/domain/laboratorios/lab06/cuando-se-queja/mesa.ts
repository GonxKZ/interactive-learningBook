import { registrar } from '../../nucleo/motor.ts';
import type { Mesa } from '../../nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import type { Estado } from './estado.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion } from './tipos.ts';

export const mesa: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesa);
