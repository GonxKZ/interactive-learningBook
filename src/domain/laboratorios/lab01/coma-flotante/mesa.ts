import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeFlotante, fichaDeFlotante } from './escenarios.ts';
import type {
  AccionDeFlotante,
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  SucesoDeFlotante,
} from './estado.ts';
import { motorDeFlotante } from './motor.ts';

export const mesaDeFlotante: Mesa<
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  AccionDeFlotante,
  SucesoDeFlotante
> = {
  ficha: fichaDeFlotante,
  motor: motorDeFlotante,
  escenarios: escenariosDeFlotante,
};

export default registrar(mesaDeFlotante);
