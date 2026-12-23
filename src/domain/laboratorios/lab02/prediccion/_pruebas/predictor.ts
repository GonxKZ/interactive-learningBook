/** Un predictor pequeño, tiras cortas y cómo llegar a un estado para probar la mesa. */
import type { PiezaViva } from '../../../nucleo/motor.ts';
import { motorDePrediccion } from '../motor.ts';
import type {
  AccionDePrediccion,
  ConfiguracionDePrediccion,
  ConfiguracionDelPredictor,
  EstadoDePrediccion,
  Tira,
} from '../tipos.ts';

const { iniciar, reducir, examinar } = motorDePrediccion;

export const PREDICTOR: ConfiguracionDelPredictor = {
  tipo: 'dos-bits',
  contadores: 8,
  bitsDeHistoria: 3,
  historias: [2, 4],
  entradasPorTabla: 8,
  bitsDeEtiqueta: 6,
  pila: 2,
};

export const configurar = (
  tira: Tira | string,
  cambios: Partial<ConfiguracionDelPredictor> = {},
): ConfiguracionDePrediccion => ({
  tira: typeof tira === 'string' ? { tipo: 'escrita', filas: tira, repeticiones: 1 } : tira,
  predictor: { ...PREDICTOR, ...cambios },
  ciclosPorFallo: 13,
});
export const programa = (...lineas: readonly string[]): Tira => ({
  tipo: 'programa',
  programa: lineas.join('\n'),
});

export const tras = (configuracion: ConfiguracionDePrediccion, ...acciones: readonly AccionDePrediccion[]) =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));
export const ver = (estado: EstadoDePrediccion, id: string): PiezaViva => {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No existe «${id}»`);
  return pieza;
};
export const APOSTAR = { tipo: 'apostar' } as const;
export const RESOLVER = { tipo: 'resolver' } as const;
export const SALTO = { tipo: 'salto' } as const;
export const varios = (cuantos: number): AccionDePrediccion => ({ tipo: 'varios', cuantos });
export const decidir = (tomado: boolean): AccionDePrediccion => ({ tipo: 'decidir', tomado });
