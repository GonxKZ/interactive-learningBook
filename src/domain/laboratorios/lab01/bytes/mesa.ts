import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeBytes, fichaDeBytes } from './escenarios.ts';
import type { AccionDeBytes, ConfiguracionDeBytes, EstadoDeBytes, SucesoDeBytes } from './estado.ts';
import { motorDeBytes } from './motor.ts';

export const mesaDeBytes: Mesa<ConfiguracionDeBytes, EstadoDeBytes, AccionDeBytes, SucesoDeBytes> = {
  ficha: fichaDeBytes,
  motor: motorDeBytes,
  escenarios: escenariosDeBytes,
};

export default registrar(mesaDeBytes);
