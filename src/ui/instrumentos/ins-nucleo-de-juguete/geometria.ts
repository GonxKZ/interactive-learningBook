/** Las cuentas del núcleo de juguete, sin nada de pantalla: qué sitio ocupa cada una y con qué está enlazada. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { dentro, leFaltan } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Estado, Fase } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Clase } from '#dominio/instrumentos/ins-nucleo-de-juguete/programas.ts';

export const idDeInstruccion = (lugar: number): IdPieza => `instruccion/${lugar + 1}`;
export const idDeUnidad = (clase: Clase): IdPieza => `unidades/${clase}`;

/** Los sitios de la ventana que hay en cada fila. */
export const COLUMNAS = 4;

/**
 * El sitio que ocupa una instrucción. La ventana es una rueda: la que entra coge el sitio de la que se fue hace una
 * vuelta, y nadie se mueve del suyo mientras está dentro.
 */
export const sitioDe = (lugar: number, ventana: number): number => lugar % ventana;

export const filasDe = ({ ventana }: Estado): number => Math.ceil(ventana / COLUMNAS);

/** Cómo se dibuja una de las de dentro. A la que tiene sus datos y no tiene unidad se la distingue. */
export type Aspecto = Fase | 'sin-unidad';

export const aspectoDe = ({ instrucciones, sinUnidad }: Estado, lugar: number): Aspecto =>
  sinUnidad.includes(lugar) ? 'sin-unidad' : (instrucciones[lugar]?.fase ?? 'fuera');

/** Qué parte de su trabajo lleva hecha la que está en marcha, contando el ciclo que se ve. */
export function hechoDe({ programa, instrucciones, ciclo }: Estado, lugar: number): number {
  const [tarda, acaba] = [programa[lugar]?.tarda, instrucciones[lugar]?.acaba];
  if (tarda === undefined || acaba === undefined || acaba === null) return 0;
  return Math.min(1, (ciclo + 1 - (acaba - tarda)) / tarda);
}

/** El registro en el que escribe, que es como se reconoce cada cadena. */
export const registroDe = (texto: string): string => /\s(\w+),/u.exec(texto)?.[1] ?? '';

export interface Cuenta {
  readonly aspecto: Aspecto;
  readonly cuantas: number;
}

/** Cuántas hay dentro de cada manera, en el orden en que pasan por ellas. */
export function cuentasDe(estado: Estado): readonly Cuenta[] {
  const todas = dentro(estado).map((lugar) => aspectoDe(estado, lugar));
  return (['espera', 'sin-unidad', 'en-marcha', 'hecha'] as const).map((aspecto) => ({
    aspecto,
    cuantas: todas.filter((uno) => uno === aspecto).length,
  }));
}

/** Las que han empezado en este ciclo en una clase de unidad: son las que ocupan su entrada. */
export const empiezanEn = ({ programa, instrucciones, ciclo }: Estado, clase: Clase): readonly number[] =>
  instrucciones.flatMap(({ fase, acaba }, lugar) => {
    const suya = programa[lugar];
    return fase === 'en-marcha' && suya?.clase === clase && acaba === ciclo + suya.tarda ? [lugar] : [];
  });

// — Las cadenas —————————————————————————————————————————————————————————————————————————————

/** Lo que mide un sitio en las unidades del dibujo de los enlaces. */
export const SITIO = 100;
/** Lo que queda a la izquierda de cada ficha, que es por donde van los enlaces. */
const CANAL = 14;

export interface Enlace {
  readonly de: IdPieza;
  readonly a: IdPieza;
  readonly camino: string;
}

/** De la que espera a la que tiene lo que le falta. En la misma columna es un eslabón por el canal de la izquierda. */
export function enlace(desde: number, hasta: number): string {
  const [x, y] = [(desde % COLUMNAS) * SITIO, (Math.floor(desde / COLUMNAS) + 0.36) * SITIO];
  const [otraX, otraY] = [(hasta % COLUMNAS) * SITIO, (Math.floor(hasta / COLUMNAS) + 0.64) * SITIO];
  if (x === otraX) return `M${x + CANAL} ${y}C${x + 1} ${y} ${x + 1} ${otraY} ${x + CANAL} ${otraY}`;
  const [borde, otroBorde] = x > otraX ? [x + CANAL, otraX + SITIO] : [x + SITIO, otraX + CANAL];
  return `M${borde} ${y}L${otroBorde} ${otraY}`;
}

export function enlacesDe(estado: Estado): readonly Enlace[] {
  return dentro(estado).flatMap((lugar) =>
    estado.instrucciones[lugar]?.fase === 'espera'
      ? leFaltan(estado, lugar).map((otra) => ({
          de: idDeInstruccion(lugar),
          a: idDeInstruccion(otra),
          camino: enlace(sitioDe(lugar, estado.ventana), sitioDe(otra, estado.ventana)),
        }))
      : [],
  );
}
