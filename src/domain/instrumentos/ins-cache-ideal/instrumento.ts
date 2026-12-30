/** Contar las líneas que cuesta un producto de matrices según el lado de la tesela y lo que cabe en la caché. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaCacheIdeal: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDeLaCacheIdeal);
