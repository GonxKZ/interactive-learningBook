/** Las cuentas de una línea de tiempo: cuánto ha trabajado cada carril y cuánto se han solapado. */
import { FASES } from './programa.ts';
import type { Fase } from './programa.ts';
import type { EstadoDeEnvios, Intervalo, Rato } from './simulacion.ts';

/** Los ratos en que un motor ha estado trabajando, en orden. */
export function trabajoDe({ operaciones }: EstadoDeEnvios, fase: Fase): readonly Intervalo[] {
  return operaciones
    .filter((operacion) => operacion.fase === fase)
    .flatMap(({ tramos }) => tramos.flatMap(({ motor }) => (motor === null ? [] : [motor])))
    .sort((a, b) => a.desde - b.desde);
}

const duracion = ({ desde, hasta }: Intervalo, ahora: number): number => (hasta ?? ahora) - desde;

/** Nanosegundos que ha trabajado un motor hasta ahora. */
export const ocupado = (estado: EstadoDeEnvios, fase: Fase): number =>
  trabajoDe(estado, fase).reduce((suma, rato) => suma + duracion(rato, estado.ahora), 0);

/** Nanosegundos que el procesador ha pasado en cada cosa, contando la que tiene entre manos. */
export function delProcesador({
  ratos,
  procesador,
  ahora,
}: EstadoDeEnvios): Readonly<Record<Rato['que'], number>> {
  const suma = { llama: 0, llena: 0, vacia: 0, usa: 0, espera: 0 };
  for (const { que, desde, hasta } of ratos) suma[que] += hasta - desde;
  if (procesador.tipo !== 'termina') suma[procesador.tipo] += ahora - procesador.desde;
  return suma;
}

/** Nanosegundos en los que han trabajado a la vez al menos `cuantos` motores. */
export function aLaVez(estado: EstadoDeEnvios, cuantos: number): number {
  const bordes = FASES.flatMap((fase) =>
    trabajoDe(estado, fase).flatMap(({ desde, hasta }) => [
      { en: desde, cambio: 1 },
      { en: hasta ?? estado.ahora, cambio: -1 },
    ]),
  ).sort((a, b) => a.en - b.en);
  let trabajando = 0;
  let desde = 0;
  let total = 0;
  for (const { en, cambio } of bordes) {
    if (trabajando >= cuantos) total += en - desde;
    trabajando += cambio;
    desde = en;
  }
  return total;
}

/** Lo que ha trabajado el carril más ocupado: el programa no puede tardar menos. */
export const carrilMasOcupado = (estado: EstadoDeEnvios): number =>
  Math.max(...FASES.map((fase) => ocupado(estado, fase)));

/** Lo que tardarían los tres motores si solo trabajara uno cada vez. */
export const unoTrasOtro = (estado: EstadoDeEnvios): number =>
  FASES.reduce((suma, fase) => suma + ocupado(estado, fase), 0);
