/** Las curvas de la ley, puestas en sus ejes, y las posiciones de los hilos en el corro. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { escenarios } from '#dominio/instrumentos/ins-escalabilidad/escenarios.ts';
import {
  costeCon,
  mejorHastaAhora,
  partida,
  rinden,
} from '#dominio/instrumentos/ins-escalabilidad/estado.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-escalabilidad/estado.ts';
import type { Serie } from '../formas/Grafica.tsx';

type Punto = readonly [x: number, y: number];

/** Las historias de una escena, cada una al acabar. De ellas salen las escalas, y así las dos se miden igual. */
const alAcabar = (escena: string): readonly Estado[] => {
  const suya = escenarios.find(({ id }) => id === escena);
  const configuraciones: readonly Configuracion[] =
    suya === undefined ? [] : [suya, suya.comparar ?? suya].map(({ configuracion }) => configuracion);
  return configuraciones.map((una) => ({ ...partida(una), hilos: una.hasta }));
};

/** Lo más que se rinde en la escena. Donde la curva la mueve quien lee, mandan los puntos medidos. */
export function topeDeLoQueRinden(escena: string, seMueve: boolean): number {
  const tope = alAcabar(escena).flatMap((estado) => [
    ...(seMueve ? [] : [rinden(estado, mejorHastaAhora(estado))]),
    ...estado.medidos,
  ]);
  return Math.ceil(Math.max(1, ...tope));
}

/** Lo más que llega a costar una de las tres partes de un pedido, en la escena. */
export const topeDeCoste = (escena: string): number =>
  Math.max(
    1,
    ...alAcabar(escena).flatMap((estado) => {
      const { turno, acuerdo } = costeCon(estado, estado.hilos);
      return [turno, acuerdo];
    }),
  );

/** Lo que pasa del tope se corta donde lo cruza, en lugar de seguir pegado al borde. */
export function hastaElTope(puntos: readonly Punto[], tope: number): readonly Punto[] {
  const cual = puntos.findIndex(([, y]) => y > tope);
  const [fuera, dentro] = [puntos[cual], puntos[cual - 1]];
  if (fuera === undefined) return puntos;
  if (dentro === undefined) return [];
  const parte = (tope - dentro[1]) / (fuera[1] - dentro[1]);
  return [...puntos.slice(0, cual), [dentro[0] + parte * (fuera[0] - dentro[0]), tope]];
}

const hiloAHilo = (hasta: number, cuanto: (hilos: number) => number): readonly Punto[] =>
  Array.from({ length: hasta }, (_, i) => [i + 1, cuanto(i + 1)]);

/** La curva hasta los hilos que se ven, la recta de los que no se estorban y, si se ha medido, los puntos. */
export function seriesDe(
  estado: Estado,
  { tope, entera, medidas }: { tope: number; entera: boolean; medidas: IdPieza },
): readonly Serie[] {
  const { hasta, hilos, medidos } = estado;
  return [
    {
      nombre: 'Lo que rinden',
      puntos: hastaElTope(
        hiloAHilo(entera ? hasta : hilos, (cuantos) => rinden(estado, cuantos)),
        tope,
      ),
    },
    {
      nombre: 'Si no se estorbaran',
      puntos: [
        [1, 1],
        [Math.min(hasta, tope), Math.min(hasta, tope)],
      ],
    },
    ...(medidos.length === 0
      ? []
      : [
          {
            id: medidas,
            nombre: 'Lo medido',
            puntos: medidos.map((medido, i): Punto => [i + 1, medido]),
            sueltos: true as const,
          },
        ]),
  ];
}

/** Dónde está cada hilo en el corro, en un cuadro de cien por cien. El primero, arriba. */
export const enCorro = (hilos: number): readonly Punto[] =>
  Array.from({ length: hilos }, (_, i) => {
    const vuelta = (2 * Math.PI * i) / hilos;
    return [50 + 42 * Math.sin(vuelta), 50 - 42 * Math.cos(vuelta)];
  });
