/** Deja correr un plan en la máquina de juguete y guarda cada paso, para compararlo con las cuentas a mano. */
import type { EstadoDeEnvios } from '../simulacion.ts';
import { motorDeEnvios } from '../motor.ts';
import type { AccionDeEnvios, SucesoDeLaMesa } from '../motor.ts';
import type { Plan } from '../programa.ts';
import { JUGUETE } from './juguete.ts';

export const motor = motorDeEnvios(JUGUETE);

export interface PasoDado {
  readonly descripcion: string;
  readonly estado: EstadoDeEnvios;
  readonly sucesos: readonly SucesoDeLaMesa[];
}

/** Los pasos del piloto automático desde un estado hasta el final, o hasta que se cumpla `parar`. */
export function correr(
  desde: EstadoDeEnvios,
  parar: (estado: EstadoDeEnvios) => boolean = () => false,
): readonly PasoDado[] {
  const pasos: PasoDado[] = [];
  let estado = desde;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const descripcion = motor.describir(accion, estado);
    const hecho = motor.reducir(estado, accion);
    estado = hecho.estado;
    pasos.push({ descripcion, ...hecho });
    if (parar(estado)) break;
  }
  return pasos;
}

/** «14000 · Acaba la copia de ida del trozo 1», paso a paso. */
export const cronologia = (plan: Plan): readonly string[] =>
  correr(motor.iniciar(plan)).map(
    ({ estado, descripcion }) => `${String(Math.round(estado.ahora * 100) / 100)} · ${descripcion}`,
  );

export const final = (plan: Plan): EstadoDeEnvios =>
  correr(motor.iniciar(plan)).at(-1)?.estado ?? motor.iniciar(plan);

/** El primer estado en que se cumple una condición. */
export function cuando(plan: Plan, condicion: (estado: EstadoDeEnvios) => boolean): EstadoDeEnvios {
  const hallado = correr(motor.iniciar(plan), condicion).at(-1)?.estado;
  if (hallado === undefined || !condicion(hallado)) throw new Error('Eso no ocurre nunca en este plan');
  return hallado;
}

export const hacer = (estado: EstadoDeEnvios, accion: AccionDeEnvios) => motor.reducir(estado, accion);
