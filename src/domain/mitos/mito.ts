/**
 * Un mito es una idea falsa, útil y muy extendida.
 *
 * No se corrige diciendo «eso es falso». Se pide al lector que prediga, se ejecuta el contraejemplo y
 * solo entonces se explica por qué la intuición era razonable y dónde se rompe.
 */
import type { Cita, IdEjemplo, IdMito } from '../compartido/identificadores.ts';
import { cumple } from '../evidencia/evidencia.ts';
import type { Expectativa, ResultadoDePaso } from '../evidencia/evidencia.ts';

export interface OpcionDeMito {
  readonly texto: string;
  /** Qué razonamiento lleva a elegirla. Se muestra después, sin reproche. */
  readonly razonamiento: string;
  /** Qué tendría que haber ocurrido al ejecutar el contraejemplo para que esta opción fuese la buena. */
  readonly ocurriria: Expectativa;
}

export interface Mito {
  readonly id: IdMito;
  /** La creencia, tal como se oye. */
  readonly creencia: string;
  /** Por qué es razonable creerlo: casi siempre acierta en el caso que todos vemos primero. */
  readonly porQueConvence: string;
  readonly reto: {
    readonly situacion: string;
    readonly pregunta: string;
    readonly opciones: readonly [OpcionDeMito, OpcionDeMito, ...OpcionDeMito[]];
  };
  /** Programa que lo desmiente al ejecutarse, y el paso cuyo resultado decide. */
  readonly contraejemplo: {
    readonly ejemplo: IdEjemplo;
    readonly paso: string;
    /** El programa que se enseña antes de apostar. Hace falta decirlo si el ejemplo tiene varios archivos. */
    readonly archivo?: string;
  };
  /** Qué ha pasado en el contraejemplo, paso a paso. */
  readonly queHaPasado: string;
  /** La idea correcta, en una frase que se pueda recordar. */
  readonly verdad: string;
  /** En qué punto exacto se rompe la intuición. */
  readonly dondeSeRompe: string;
  readonly citas: readonly [Cita, ...Cita[]];
}

/**
 * Índice de la opción que acertó, según lo que ocurrió de verdad. `null` si ninguna lo describe o si lo
 * describen varias: entonces el reto está mal planteado y no puede publicarse.
 */
export function opcionCorrecta(mito: Mito, resultado: ResultadoDePaso): number | null {
  const aciertos = mito.reto.opciones.flatMap((opcion, indice) =>
    cumple(opcion.ocurriria, resultado) ? [indice] : [],
  );
  const [unico, otro] = aciertos;
  return unico === undefined || otro !== undefined ? null : unico;
}

export function definirMito(mito: Mito): Mito {
  return mito;
}
