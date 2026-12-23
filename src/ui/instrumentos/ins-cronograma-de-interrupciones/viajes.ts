/** Qué viaja por el cronograma en cada paso. */
import type { Estado } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';
import type { Ocurrido } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/instrumento.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { cuantosMarcos } from './geometria.ts';

const PALABRAS = '8 palabras';
const marcoDeArriba = (estado: Estado): string => `pila/marco-${cuantosMarcos(estado) - 1}`;
const piezaDe = (fuente: number | null): string =>
  fuente === null ? 'programa' : `controlador/fuente-${fuente}`;

/**
 * Las ocho palabras de lo que se interrumpe van a la pila, y al volver salen de ella. Viajan mientras el procesador apila,
 * que es lo que acaba cuando empieza el manejador, y no mientras corre todavía lo que se va a interrumpir.
 */
export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Ocurrido[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  const interrumpido = piezaDe(anterior.activas.at(-1)?.fuente ?? null);
  return sucesos.flatMap(({ suceso }) => {
    if (suceso.tipo === 'empieza' && suceso.durante === 'apila')
      return [{ desde: interrumpido, hacia: marcoDeArriba(anterior), que: PALABRAS }];
    return suceso.tipo === 'vuelve'
      ? [{ desde: marcoDeArriba(anterior), hacia: piezaDe(suceso.a?.fuente ?? null), que: PALABRAS }]
      : [];
  });
}
