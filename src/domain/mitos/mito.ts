/**
 * Un mito es una idea falsa, útil y muy extendida.
 *
 * No se corrige diciendo «eso es falso». Se pide al lector que prediga, se ejecuta el contraejemplo y
 * solo entonces se explica por qué la intuición era razonable y dónde se rompe.
 */
import type { Cita, IdCapitulo, IdEjemplo, IdMito } from '../compartido/identificadores.ts';

export interface OpcionDeMito {
  readonly texto: string;
  /** Qué razonamiento lleva a elegirla. Se muestra después, sin reproche. */
  readonly razonamiento: string;
}

export interface Mito {
  readonly id: IdMito;
  readonly slug: string;
  /** La creencia, tal como se oye. */
  readonly creencia: string;
  /** Por qué es razonable creerlo: casi siempre acierta en el caso que todos vemos primero. */
  readonly porQueConvence: string;
  readonly reto: {
    readonly situacion: string;
    readonly pregunta: string;
    readonly opciones: readonly [OpcionDeMito, OpcionDeMito, ...OpcionDeMito[]];
    readonly correcta: number;
  };
  /** Programa que lo desmiente al ejecutarse. */
  readonly contraejemplo: IdEjemplo;
  /** Qué ha pasado en el contraejemplo, paso a paso. */
  readonly queHaPasado: string;
  /** La idea correcta, en una frase que se pueda recordar. */
  readonly verdad: string;
  /** En qué punto exacto se rompe la intuición. */
  readonly dondeSeRompe: string;
  readonly capitulo: IdCapitulo;
  readonly citas: readonly [Cita, ...Cita[]];
}

export function definirMito(mito: Mito): Mito {
  return mito;
}
