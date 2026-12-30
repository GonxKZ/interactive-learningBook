/** El plano con dos ejes del capítulo «Ámbito y vida»: el texto hacia abajo y el tiempo hacia la derecha. */
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { ficha } from './ficha.ts';
import { motor, type Accion, type Configuracion, type Estado } from './motor.ts';
import type { Suceso } from './sucesos.ts';

export const mesaDeTextoYTiempo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeTextoYTiempo);
