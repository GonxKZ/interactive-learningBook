/** Lo que se lleva gastado, llamada a llamada, como un camino que sube. */
import { PRECIOS } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import type { Hecha } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';

type Punto = readonly [llamadas: number, pasos: number];

/** Hasta dónde llega el eje de los pasos. Depende solo de cuántas llamadas son, y así no adelanta cómo acaba. */
export const topeDe = (llamadas: number): number => llamadas * PRECIOS.interpretar + 90;

/** Por dónde pasa lo gastado. Compilar y volver son escalones, porque se pagan de una vez. */
export const puntosDe = (historia: readonly Hecha[]): readonly Punto[] => [
  [0, 0],
  ...historia.flatMap(({ como, compila, gastado }, lugar): readonly Punto[] => [
    ...(como === 'vuelve'
      ? [[lugar, (historia[lugar - 1]?.gastado ?? 0) + PRECIOS.volver] satisfies Punto]
      : []),
    ...(compila ? [[lugar + 1, gastado - PRECIOS.compilar] satisfies Punto] : []),
    [lugar + 1, gastado],
  ]),
];
