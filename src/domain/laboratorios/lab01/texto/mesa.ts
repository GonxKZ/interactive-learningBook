import { registrar, type Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeTexto, fichaDeTexto } from './escenarios.ts';
import type { AccionDeTexto, ConfiguracionDeTexto, EstadoDeTexto, SucesoDeTexto } from './estado.ts';
import { motorDeTexto } from './motor.ts';

export const mesaDeTexto: Mesa<ConfiguracionDeTexto, EstadoDeTexto, AccionDeTexto, SucesoDeTexto> = {
  ficha: fichaDeTexto,
  motor: motorDeTexto,
  escenarios: escenariosDeTexto,
};

export default registrar(mesaDeTexto);
