import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeReemplazo } from './escenarios.ts';
import { fichaDeReemplazo } from './ficha.ts';
import { motorDeReemplazo } from './motor.ts';
import type {
  AccionDeReemplazo,
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  SucesoDeReemplazo,
} from './tipos.ts';

export const mesaDeReemplazo: Mesa<
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  AccionDeReemplazo,
  SucesoDeReemplazo
> = {
  ficha: fichaDeReemplazo,
  motor: motorDeReemplazo,
  escenarios: escenariosDeReemplazo,
};

export default registrar(mesaDeReemplazo);
