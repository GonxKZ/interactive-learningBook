import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeTraduccion } from './escenarios.ts';
import { fichaDeTraduccion } from './ficha.ts';
import { motorDeTraduccion } from './motor.ts';
import type {
  AccionDeTraduccion,
  ConfiguracionDeTraduccion,
  EstadoDeTraduccion,
  SucesoDeTraduccion,
} from './tipos.ts';

export const mesaDeTraduccion: Mesa<
  ConfiguracionDeTraduccion,
  EstadoDeTraduccion,
  AccionDeTraduccion,
  SucesoDeTraduccion
> = {
  ficha: fichaDeTraduccion,
  motor: motorDeTraduccion,
  escenarios: escenariosDeTraduccion,
};

export default registrar(mesaDeTraduccion);
