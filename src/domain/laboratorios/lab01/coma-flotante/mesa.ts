import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeComaFlotante, fichaDeComaFlotante } from './escenarios.ts';
import {
  motorDeComaFlotante,
  type AccionDeFlotante,
  type ConfiguracionDeFlotante,
  type EstadoDeFlotante,
  type SucesoDeFlotante,
} from './motor.ts';

export const mesaDeComaFlotante: Mesa<
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  AccionDeFlotante,
  SucesoDeFlotante
> = {
  ficha: fichaDeComaFlotante,
  motor: motorDeComaFlotante,
  escenarios: escenariosDeComaFlotante,
};

export default registrar(mesaDeComaFlotante);
