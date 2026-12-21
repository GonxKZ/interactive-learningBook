/** Las escenas de la mesa `prediccion`, en el orden en que se descubren. */
import type { Escenario } from '../../nucleo/motor.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  ConfiguracionDelPredictor,
  EstadoDePrediccion,
  Tira,
  TipoDePredictor,
} from './tipos.ts';

export type EscenaDePrediccion = Escenario<ConfiguracionDePrediccion, EstadoDePrediccion, AccionDePrediccion>;

/** Lo que se pierde de media en un Zen 4 (amd-2023-sog-zen4-57647, pág. 21: entre 11 y 18, casi siempre 13). */
const CICLOS_POR_FALLO = 13;

const lineas = (...instrucciones: readonly string[]): string => instrucciones.join('\n');

const con = (
  tipo: TipoDePredictor,
  cambios: Partial<ConfiguracionDelPredictor> = {},
): ConfiguracionDelPredictor => ({
  tipo,
  contadores: 16,
  bitsDeHistoria: 4,
  historias: [4, 8, 16, 32],
  entradasPorTabla: 32,
  bitsDeEtiqueta: 8,
  pila: 8,
  ...cambios,
});

const mesa = (
  tira: Tira,
  predictor: ConfiguracionDelPredictor,
  deSaltoEnSalto = false,
): ConfiguracionDePrediccion => ({
  tira,
  predictor,
  ciclosPorFallo: CICLOS_POR_FALLO,
  ...(deSaltoEnSalto ? { deSaltoEnSalto } : {}),
});

const fallosDelSitio = ({ cuentas }: EstadoDePrediccion, sitio: number): number =>
  cuentas[sitio]?.fallos ?? 0;
const fallosDe = ({ cuentas }: EstadoDePrediccion): number =>
  cuentas.reduce((total, { fallos }) => total + fallos, 0);

export { con, mesa, lineas, fallosDelSitio, fallosDe };
export const escenas: readonly [EscenaDePrediccion, ...EscenaDePrediccion[]] = [
  {
    id: 'libre',
    titulo: 'x',
    invitacion: 'x',
    configuracion: mesa({ tipo: 'lector' }, con('gshare')),
    horizonte: 40,
    fotogramas: [1],
  },
];
