/**
 * Una fórmula que se entiende y se toca: cada símbolo dice qué es y cómo se lee, y al moverlo se ve
 * cómo responde el resultado.
 */
import type { Cita, IdEcuacion } from '../compartido/identificadores.ts';

export type Unidad = string | readonly [una: string, varias: string] | null;

export interface Simbolo {
  /** Nombre con el que `calcular` lo recibe. */
  readonly id: string;
  /** Notación LaTeX, la misma que aparece en la fórmula. */
  readonly tex: string;
  readonly nombre: string;
  /** Cómo se dice en voz alta: «ge sub pe». */
  readonly seLee: string;
  readonly queEs: string;
  /** `null` si es una proporción o un recuento sin unidad. Si cambia con el número, las dos: `['página', 'páginas']`. */
  readonly unidad: Unidad;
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
  readonly resultado: Pick<Simbolo, 'tex' | 'nombre' | 'seLee' | 'unidad' | 'queEs'> & {
    /** Cómo se mide la altura de las curvas. De diez en diez si el resultado recorre muchos órdenes de magnitud. */
    readonly escala?: Simbolo['escala'];
  };
  /**
   * En la línea con números, cada valor lleva su unidad. Hace falta cuando las unidades esconden un factor: con
   * milisegundos y megabytes por segundo, los números solos no dan el resultado.
   */
  readonly unidadesDentro?: boolean;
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
