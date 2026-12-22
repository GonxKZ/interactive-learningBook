import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeEnteros, fichaDeEnteros } from './escenarios.ts';
import type { AccionDeEnteros, ConfiguracionDeEnteros, EstadoDeEnteros, SucesoDeEnteros } from './estado.ts';
import { motorDeEnteros } from './motor.ts';

export const mesaDeEnteros: Mesa<ConfiguracionDeEnteros, EstadoDeEnteros, AccionDeEnteros, SucesoDeEnteros> =
  {
    ficha: fichaDeEnteros,
    motor: motorDeEnteros,
    escenarios: escenariosDeEnteros,
  };

export default registrar(mesaDeEnteros);
