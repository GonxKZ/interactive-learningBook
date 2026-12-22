import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { AccionDeRaft } from './acciones.ts';
import { escenariosDeRaft } from './escenarios.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import type { SucesoDeRaft } from './sucesos.ts';

const RECURSO = '16_pap_2014_ongaro_ousterhout_raft';

const ficha: FichaDeMesa = {
  id: 'lab11/raft',
  titulo: 'Cinco servidores que se ponen de acuerdo',
  resumen: 'x',
  representa: ['x'],
  omite: ['x'],
  fuentes: [{ recurso: RECURSO, lugar: 'x' }],
};

export const mesaDeRaft: Mesa<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft, SucesoDeRaft> = {
  ficha,
  motor: motorDeRaft,
  escenarios: escenariosDeRaft,
};

export default registrar(mesaDeRaft);
