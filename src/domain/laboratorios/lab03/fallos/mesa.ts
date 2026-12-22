import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeFallos } from './escenarios.ts';
import { fichaDeFallos } from './ficha.ts';
import { motorDeFallos } from './motor.ts';
import type {
  AccionDeFallos,
  ConfiguracionDeFallos,
  EstadoDeFallos,
  SucesoDeFallos,
} from './tipos.ts';

export const mesaDeFallos: Mesa<
  ConfiguracionDeFallos,
  EstadoDeFallos,
  AccionDeFallos,
  SucesoDeFallos
> = {
  ficha: fichaDeFallos,
  motor: motorDeFallos,
  escenarios: escenariosDeFallos,
};

export default registrar(mesaDeFallos);
