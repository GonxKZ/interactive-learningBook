/** Un trozo de una línea, lo que tiene que esperar y lo que deja hecho. */
import type { Edicion, Memoria } from './estado.ts';

export interface Evaluacion {
  readonly id: string;
  /** Lo que se evalúa, tal como está escrito, y en qué letra de la línea empieza. */
  readonly trozo: string;
  readonly de: number;
  /** «Leer `puntos`». */
  readonly nombre: string;
  /** El nombre en su tarjeta, si lo que hay alrededor ya dice lo demás. */
  readonly corto?: string;
  /** «Se lee `puntos`», sin punto. */
  readonly accion: string;
  readonly explicacion: string;
  readonly tras: readonly string[];
  readonly trasDesde17?: readonly string[];
  /** El argumento al que pertenece. Desde C++17, un argumento no se mezcla con otro. */
  readonly argumento?: string;
  /** Una llamada no se mezcla con nada de fuera, en ninguna edición. */
  readonly esLlamada: boolean;
  readonly lee: readonly string[];
  readonly cambia: readonly string[];
  /** Lo que deja hecho: la memoria de después y, si da uno, su valor. */
  readonly hacer: (memoria: Memoria) => { readonly memoria: Memoria; readonly valor: number | null };
  readonly lanza?: boolean;
  /** Si nadie elige, va antes la que tenga menos. */
  readonly turno: number;
}

/** Algo que cambia mientras se evalúa la línea. */
export interface Variable {
  readonly nombre: string;
  readonly valor: number;
  readonly explicacion: string;
  /** Cómo se lee cada valor, si lo que importa no es el número. */
  readonly seLee?: readonly string[];
  /** «`i` pasa de 1 a 2». */
  readonly cuenta: (antes: number, despues: number) => string;
}

export interface Expresion {
  readonly linea: string;
  /** Lo que vale cada una antes de empezar. */
  readonly variables: Readonly<Record<string, Variable>>;
  readonly evaluaciones: readonly Evaluacion[];
  readonly salida: (memoria: Memoria) => string;
}

type Hacer = Evaluacion['hacer'];

export const variable = ({ variables }: Memoria, nombre: string): number => variables[nombre] ?? 0;
export const valorDe = ({ valores }: Memoria, id: string): number => valores[id] ?? 0;

/** Pone una variable a lo que diga `cuanto`, y no da ningún valor. */
export const poner =
  (nombre: string, cuanto: (antes: number) => number): Hacer =>
  (memoria) => ({
    memoria: {
      ...memoria,
      variables: { ...memoria.variables, [nombre]: cuanto(variable(memoria, nombre)) },
    },
    valor: null,
  });

export const leer =
  (nombre: string): Hacer =>
  (memoria) => ({ memoria, valor: variable(memoria, nombre) });

/** Da un valor que sale de otros, sin tocar nada. */
export const dar =
  (valor: (memoria: Memoria) => number | null): Hacer =>
  (memoria) => ({ memoria, valor: valor(memoria) });

/** Una función que escribe una letra y, si es un número lo que devuelve, cuál. */
export const escribir =
  (letra: string, valor: number | null): Hacer =>
  (memoria) => ({
    memoria: { ...memoria, escrito: [memoria.escrito, letra].join(' ').trim() },
    valor,
  });

/** A quién espera una evaluación en esa edición. */
export const esperaA = (
  { tras, trasDesde17 = [] }: Pick<Evaluacion, 'tras' | 'trasDesde17'>,
  edicion: Edicion,
): readonly string[] => (edicion === 'cpp17' ? [...tras, ...trasDesde17] : tras);
