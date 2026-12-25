/**
 * El programa puesto en fila, de arriba abajo y de izquierda a derecha, y la ventana como lo que es: un marco que se
 * desliza sobre él. Se entra y se retira en orden, así que lo que hay dentro es siempre un trozo seguido.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { dentro, leFaltan } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Estado, Fase } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Clase } from '#dominio/instrumentos/ins-nucleo-de-juguete/programas.ts';

export const idDeInstruccion = (lugar: number): IdPieza => `instruccion/${lugar + 1}`;
export const idDeUnidad = (clase: Clase): IdPieza => `unidades/${clase}`;

// — Cómo se coloca el programa ——————————————————————————————————————————————————————————————

/** Sin cadenas, dos filas: caben el doble de instrucciones en el mismo ancho. */
const FILAS_SIN_CADENAS = 2;

/** Una fila por cadena, y así cada una tiene a su izquierda la que le da el dato. */
export function filasDe({ programa }: Pick<Estado, 'programa'>): number {
  const saltos = programa.flatMap(({ usa }, lugar) => usa.map((otra) => lugar - otra));
  return saltos.length === 0 ? FILAS_SIN_CADENAS : Math.max(...saltos);
}

export interface Sitio {
  readonly columna: number;
  readonly fila: number;
}

export const sitioDe = (lugar: number, filas: number): Sitio => ({
  columna: Math.floor(lugar / filas),
  fila: lugar % filas,
});

/** Cómo se dibuja una. A la que tiene sus datos y no tiene unidad se la distingue de la que espera un dato. */
export type Aspecto = Fase | 'sin-unidad';

export const aspectoDe = ({ instrucciones, sinUnidad }: Estado, lugar: number): Aspecto =>
  sinUnidad.includes(lugar) ? 'sin-unidad' : (instrucciones[lugar]?.fase ?? 'fuera');

/** Qué parte de su trabajo lleva hecha la que está en marcha, contando el ciclo que se ve. */
export function hechoDe({ programa, instrucciones, ciclo }: Estado, lugar: number): number {
  const [tarda, acaba] = [programa[lugar]?.tarda, instrucciones[lugar]?.acaba];
  if (tarda === undefined || acaba === undefined || acaba === null) return 0;
  return Math.min(1, (ciclo + 1 - (acaba - tarda)) / tarda);
}

/** Lo que cabe de su texto en una casilla: el registro de su cadena o, si no hay cadenas, la operación. */
export function abreviado(texto: string, conCadenas: boolean): string {
  const [operacion = '', destino = ''] = texto.split(/[\s,]+/u);
  return conCadenas ? destino : operacion;
}

/** Las que han empezado en este ciclo en una clase de unidad: son las que ocupan su entrada. */
export const empiezanEn = ({ programa, instrucciones, ciclo }: Estado, clase: Clase): readonly number[] =>
  instrucciones.flatMap(({ fase, acaba }, lugar) => {
    const suya = programa[lugar];
    return fase === 'en-marcha' && suya?.clase === clase && acaba === ciclo + suya.tarda ? [lugar] : [];
  });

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

// — El marco ————————————————————————————————————————————————————————————————————————————————

/** Lo que mide una casilla en las unidades del dibujo. */
export const CASILLA = 100;

/** Desde la primera sin retirar hasta la última que cabe. `null` si ya se han retirado todas. */
export function loQueCabe({ programa, instrucciones, ventana }: Estado): readonly [number, number] | null {
  const primera = instrucciones.findIndex(({ fase }) => fase !== 'retirada');
  return primera === -1 ? null : [primera, Math.min(programa.length, primera + ventana) - 1];
}

/**
 * El borde de un trozo seguido del programa. Puede empezar y acabar a mitad de una columna, y entonces hace un escalón,
 * como lo que se marca con el ratón en un texto.
 */
export function bordeDe([primera, ultima]: readonly [number, number], filas: number): string {
  const [desde, hasta] = [sitioDe(primera, filas), sitioDe(ultima, filas)];
  const [arriba, abajo] = [0, filas];
  // Si el trozo no llega a dar la vuelta, son dos tiras que no se tocan, o una sola.
  if (hasta.columna === desde.columna) {
    return caja([desde.columna, desde.fila], [desde.columna + 1, hasta.fila + 1]);
  }
  if (hasta.columna === desde.columna + 1 && hasta.fila < desde.fila) {
    return (
      caja([desde.columna, desde.fila], [desde.columna + 1, abajo]) +
      caja([hasta.columna, arriba], [hasta.columna + 1, hasta.fila + 1])
    );
  }
  const puntos: readonly (readonly [number, number])[] = [
    [desde.columna, desde.fila],
    [desde.columna + 1, desde.fila],
    [desde.columna + 1, arriba],
    [hasta.columna + 1, arriba],
    [hasta.columna + 1, hasta.fila + 1],
    [hasta.columna, hasta.fila + 1],
    [hasta.columna, abajo],
    [desde.columna, abajo],
  ];
  const distintos = puntos.filter(
    ([x, y], cual) => cual === 0 || x !== puntos[cual - 1]?.[0] || y !== puntos[cual - 1]?.[1],
  );
  return `M${distintos.map(([x, y]) => `${x * CASILLA} ${y * CASILLA}`).join('L')}Z`;
}

const caja = ([x, y]: readonly [number, number], [otraX, otraY]: readonly [number, number]): string =>
  `M${x * CASILLA} ${y * CASILLA}H${otraX * CASILLA}V${otraY * CASILLA}H${x * CASILLA}Z`;

// — Las cadenas —————————————————————————————————————————————————————————————————————————————

/** Lo que ocupa la ficha dentro de su casilla, contado desde la orilla. */
const ORILLA = 12;

export interface Eslabon {
  readonly de: IdPieza;
  readonly a: IdPieza;
  /** La que necesita el dato lo está esperando. */
  readonly espera: boolean;
  readonly camino: string;
}

/** De cada una a la que le da el dato, que está a su izquierda en la misma fila. */
export function eslabonesDe(estado: Estado): readonly Eslabon[] {
  const filas = filasDe(estado);
  return estado.programa.flatMap(({ usa }, lugar) => {
    const faltan = estado.instrucciones[lugar]?.fase === 'espera' ? leFaltan(estado, lugar) : [];
    const { columna, fila } = sitioDe(lugar, filas);
    const altura = (fila + 0.5) * CASILLA;
    return usa.map((otra) => ({
      de: idDeInstruccion(lugar),
      a: idDeInstruccion(otra),
      espera: faltan.includes(otra),
      camino: `M${columna * CASILLA + ORILLA} ${altura}H${(sitioDe(otra, filas).columna + 1) * CASILLA - ORILLA}`,
    }));
  });
}
