/**
 * Una fórmula que se entiende y se toca: cada símbolo dice qué es y cómo se lee, y al moverlo se ve
 * cómo responde el resultado.
 */
import type { Cita, IdEcuacion } from '../compartido/identificadores.ts';

export interface Simbolo {
  /** Nombre con el que `calcular` lo recibe. */
  readonly id: string;
  /** Notación LaTeX, la misma que aparece en la fórmula. */
  readonly tex: string;
  readonly nombre: string;
  /** Cómo se dice en voz alta: «ge sub pe». */
  readonly seLee: string;
  readonly queEs: string;
  /** `null` si es una proporción o un recuento sin unidad. */
  readonly unidad: string | null;
  readonly minimo: number;
  readonly maximo: number;
  readonly paso: number;
  readonly inicial: number;
  /** Logarítmica cuando lo interesante ocurre a lo largo de varios órdenes de magnitud. */
  readonly escala: 'lineal' | 'logaritmica';
}

export interface Ecuacion {
  readonly id: IdEcuacion;
  readonly titulo: string;
  readonly tex: string;
  /** La fórmula entera, leída como una frase. */
  readonly seLee: string;
  readonly simbolos: readonly [Simbolo, ...Simbolo[]];
  readonly resultado: Pick<Simbolo, 'tex' | 'nombre' | 'seLee' | 'unidad' | 'queEs'>;
  readonly calcular: (valores: Readonly<Record<string, number>>) => number;
  /** Un caso con números pequeños, resuelto a mano paso a paso. */
  readonly ejemplo: {
    readonly valores: Readonly<Record<string, number>>;
    readonly desarrollo: readonly string[];
  };
  /** Qué supone la fórmula y cuándo deja de valer. */
  readonly limites: string;
  readonly cita: Cita;
}
