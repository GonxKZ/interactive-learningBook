import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeEnteros, fichaDeEnteros } from './escenarios.ts';
import {
  motorDeEnteros,
  type AccionDeEnteros,
  type ConfiguracionDeEnteros,
  type EstadoDeEnteros,
  type SucesoDeEnteros,
} from './motor.ts';

export const mesaDeEnteros: Mesa<ConfiguracionDeEnteros, EstadoDeEnteros, AccionDeEnteros, SucesoDeEnteros> =
  {
    ficha: fichaDeEnteros,
    motor: motorDeEnteros,
    escenarios: escenariosDeEnteros,
  };

export default registrar(mesaDeEnteros);
