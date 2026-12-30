/** Medir un servidor que se para: lo que ve quien espera la respuesta y lo que ve quien pide a su hora. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { ficha } from './ficha.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaOmision: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDeLaOmision);
