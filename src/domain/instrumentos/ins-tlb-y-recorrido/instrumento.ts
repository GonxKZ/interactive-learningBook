/** Una TLB pequeña que se puede ver entera, con un bucle que la aprovecha o la estropea según el orden en que lee. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaTlb: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDeLaTlb);
