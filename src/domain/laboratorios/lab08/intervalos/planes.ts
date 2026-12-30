/** Las operaciones de la mesa, planeadas enteras sobre la estructura tal como está. */
import { aplicarGrabados, crearGrabadora } from '../comun/grabadora.ts';
import { fenwick } from './fenwick.ts';
import type { Hecho, Manera, Paso, Resultado } from './hechos.ts';
import { CUANTO_COMO_MUCHO, elementosDe } from './modelo.ts';
import type { Cabecera, EstadoDeIntervalos, Estrategia, Operacion } from './modelo.ts';
import { notas } from './notas.ts';
import { array, prefijos } from './seguidas.ts';
import { segmentos } from './segmentos.ts';

const MANERAS: Readonly<Record<Estrategia, Manera>> = { array, prefijos, fenwick, segmentos, notas };

export interface Plan {
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

export type Motivo = 'no-existe' | 'al-reves' | 'cuanto-raro' | 'nada-que-anadir';

export function motivoParaNoHacer(
  { forma }: EstadoDeIntervalos,
  { tipo, desde, hasta, cuanto }: Operacion,
): Motivo | null {
  const existe = (elemento: number): boolean =>
    Number.isInteger(elemento) && elemento >= 1 && elemento <= elementosDe(forma);
  if (!existe(desde) || !existe(hasta)) return 'no-existe';
  if (desde > hasta) return 'al-reves';
  if (tipo === 'preguntar') return null;
  if (cuanto === 0) return 'nada-que-anadir';
  return Number.isInteger(cuanto) && Math.abs(cuanto) <= CUANTO_COMO_MUCHO ? null : 'cuanto-raro';
}

export function planear(estado: EstadoDeIntervalos, operacion: Operacion): Plan {
  const { forma } = estado;
  const g = crearGrabadora<Hecho, Cabecera>(estado);
  const manera = MANERAS[forma.estrategia];
  if (operacion.tipo === 'preguntar') {
    const { desde, hasta } = operacion;
    const valor = manera.preguntar(g, forma, { desde, hasta });
    return { pasos: g.pasos(), resultado: { tipo: 'suma', valor } };
  }
  manera.anadir(g, forma, operacion);
  return { pasos: g.pasos(), resultado: { tipo: 'anadido' } };
}

export const aplicarPaso = (estado: EstadoDeIntervalos, paso: Paso): EstadoDeIntervalos =>
  aplicarGrabados(estado, [paso]);

export const aplicarPlan = (estado: EstadoDeIntervalos, { pasos }: Plan): EstadoDeIntervalos =>
  aplicarGrabados(estado, pasos);
