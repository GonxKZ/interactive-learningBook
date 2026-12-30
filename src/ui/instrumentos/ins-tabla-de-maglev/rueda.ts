/**
 * Dónde cae cada cosa en la rueda. Todo va en `em`, desde el centro, y así la rueda entera crece de una vez cuando hay más sitio.
 *
 * Las casillas son cuadradas, y en un círculo justo las de las esquinas se pisarían. Por eso la rueda sale un poco más hacia sus
 * esquinas, que es donde sobra papel.
 */
import type { Casillas } from '#dominio/instrumentos/ins-tabla-de-maglev/tabla.ts';

export interface Punto {
  readonly x: number;
  readonly y: number;
}
export interface Rueda {
  /** El lado de una casilla y el de una de la tabla de antes. */
  readonly grande: number;
  readonly chica: number;
  /** El grueso del cerco que se pone a las que cambian sin motivo. En píxeles, para que no se emborrone. */
  readonly cerco: number;
  readonly casillas: readonly Punto[];
  /** Donde cae la misma casilla de la tabla de antes, hacia dentro. */
  readonly viejas: readonly Punto[];
  /** Donde llegan las rayas de la lista. */
  readonly puntas: readonly Punto[];
  /** La mitad del lado del cuadrado que queda libre en el centro. */
  readonly libre: number;
}

/** Lo que mide de lado la rueda. */
export const LADO = 15.5;
const LADOS: Readonly<Record<Casillas, readonly [grande: number, chica: number, cerco: number]>> = {
  7: [2.5, 1.5, 1.5],
  8: [2.5, 1.5, 1.5],
  13: [2.375, 1.4375, 1.5],
  19: [1.8125, 1.1875, 1],
};
/** Lo que se deja entre una casilla y su vieja, y entre un cuadrado y la punta de una raya. */
const ENTRE = 0.125;
const HASTA_LA_RAYA = 0.5;

/** La 0 está arriba, y van como las horas de un reloj. */
const anguloDe = (casilla: number, casillas: number): number =>
  (2 * Math.PI * casilla) / casillas - Math.PI / 2;

export function ruedaDe(cuantas: Casillas, conLaDeAntes: boolean): Rueda {
  const [grande, chica, cerco] = LADOS[cuantas];
  const radio = (LADO - grande) / 2;
  const sitios = Array.from({ length: cuantas }, (_, i) => {
    const angulo = anguloDe(i, cuantas);
    const [x, y] = [Math.cos(angulo), Math.sin(angulo)];
    const a = (lejos: number): Punto => ({ x: x * lejos, y: y * lejos });
    const lejos = radio * (Math.abs(x) ** 3 + Math.abs(y) ** 3) ** (-1 / 3);
    /** Lo que hay que andar hacia el centro para dejar atrás un cuadrado, según por dónde se salga. */
    const salir = 1 / Math.max(Math.abs(x), Math.abs(y));
    const junto = (grande + chica) / 2 + ENTRE;
    const dentro = lejos - Math.max(junto + ENTRE, junto * salir);
    const punta = conLaDeAntes ? dentro - (chica / 2) * salir : lejos - (grande / 2) * salir;
    return { casilla: a(lejos), vieja: a(dentro), punta: a(punta - HASTA_LA_RAYA) };
  });
  const [mas, lado] = conLaDeAntes
    ? [sitios.map(({ vieja }) => vieja), chica]
    : [sitios.map(({ casilla }) => casilla), grande];
  return {
    grande,
    chica,
    cerco,
    casillas: sitios.map(({ casilla }) => casilla),
    viejas: conLaDeAntes ? sitios.map(({ vieja }) => vieja) : [],
    puntas: sitios.map(({ punta }) => punta),
    libre: Math.min(...mas.map(({ x, y }) => Math.max(Math.abs(x), Math.abs(y)))) - lado / 2 - ENTRE,
  };
}
