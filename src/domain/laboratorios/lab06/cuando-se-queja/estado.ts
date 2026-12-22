import { MOMENTOS } from './reglas.ts';
import type { Momento, Queja } from './reglas.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

/** Hasta dónde ha llegado un lenguaje. */
export interface Franja {
  /** El último momento por el que ha pasado; nulo si la función no está escrita. */
  readonly momento: Momento | null;
  /** Si se ha quejado en ese momento. Ahí se para. */
  readonly queja: Queja | null;
  /** Lo que ha escrito el programa al acabar. */
  readonly salida: readonly number[] | null;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly franjas: Readonly<Record<Lenguaje, Franja>>;
}

export const SIN_ESCRIBIR: Franja = { momento: null, queja: null, salida: null };

const ordenDe = (momento: Momento | null): number => (momento === null ? -1 : MOMENTOS.indexOf(momento));

/** Lo que le toca a una franja, o nulo si se ha parado o ha llegado al final. */
export const momentoPendiente = ({ momento, queja }: Franja): Momento | null =>
  queja === null ? (MOMENTOS[ordenDe(momento) + 1] ?? null) : null;

export interface Turno {
  readonly lenguaje: Lenguaje;
  readonly momento: Momento;
}

/** Las que pueden seguir, primero las que van más atrás. Los lenguajes pasan juntos de un momento a otro. */
export function turnosDe({ franjas }: Estado): readonly Turno[] {
  const turnos = LENGUAJES.flatMap((lenguaje) => {
    const momento = momentoPendiente(franjas[lenguaje]);
    return momento === null ? [] : [{ lenguaje, momento }];
  });
  const primero = Math.min(...turnos.map(({ momento }) => ordenDe(momento)));
  return turnos.filter(({ momento }) => ordenDe(momento) === primero);
}

export const conFranja = (estado: Estado, lenguaje: Lenguaje, franja: Franja): Estado => ({
  ...estado,
  franjas: { ...estado.franjas, [lenguaje]: franja },
});

export const todas = (franja: (lenguaje: Lenguaje) => Franja): Estado['franjas'] => ({
  cpp: franja('cpp'),
  conceptos: franja('conceptos'),
  rust: franja('rust'),
  java: franja('java'),
  typescript: franja('typescript'),
  python: franja('python'),
});
