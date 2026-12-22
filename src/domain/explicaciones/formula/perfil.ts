/**
 * Qué le pasa al resultado al recorrer un símbolo con los demás quietos. Todos los perfiles de una fórmula se
 * dibujan con la misma escala: así se ve de un vistazo qué símbolo manda, y el punto en el que se está queda a
 * la misma altura en todos.
 */
import type { Ecuacion } from '../ecuacion.ts';
import { recorridoDe } from './recorrido.ts';

export type Valores = Readonly<Record<string, number>>;

export interface Perfil {
  readonly id: string;
  /** Las paradas del símbolo. */
  readonly recorrido: readonly number[];
  /** El resultado en cada parada. No siempre es un número: al dividir por cero no lo hay. */
  readonly resultados: readonly number[];
}

export interface Escala {
  readonly minimo: number;
  readonly maximo: number;
  /** De diez en diez cuando entre lo más pequeño y lo más grande hay demasiada diferencia para verla junta. */
  readonly logaritmica: boolean;
}

/** A partir de cuántas veces más grande se pasa a la escala logarítmica. */
const MUCHAS_VECES = 100;

export const inicialesDe = ({ simbolos }: Pick<Ecuacion, 'simbolos'>): Valores =>
  Object.fromEntries(simbolos.map(({ id, inicial }) => [id, inicial]));

export function perfilesDe(
  { simbolos, calcular }: Pick<Ecuacion, 'simbolos' | 'calcular'>,
  valores: Valores,
): readonly Perfil[] {
  return simbolos.map((simbolo) => {
    const { id, inicial } = simbolo;
    const recorrido = recorridoDe(simbolo, [inicial, valores[id] ?? inicial]);
    return { id, recorrido, resultados: recorrido.map((valor) => calcular({ ...valores, [id]: valor })) };
  });
}

export function escalaDe(perfiles: readonly Perfil[]): Escala {
  const todos = perfiles.flatMap(({ resultados }) => resultados.filter(Number.isFinite));
  const minimo = todos.reduce((menor, uno) => Math.min(menor, uno), Infinity);
  const maximo = todos.reduce((mayor, uno) => Math.max(mayor, uno), -Infinity);
  if (minimo > maximo) return { minimo: 0, maximo: 1, logaritmica: false };
  if (minimo > 0 && maximo / minimo > MUCHAS_VECES) return { minimo, maximo, logaritmica: true };
  // Si no hay negativos, la escala sale de cero: la mitad de alto es la mitad de cantidad.
  return { minimo: Math.min(0, minimo), maximo: Math.max(0, maximo), logaritmica: false };
}

/** A qué altura queda un resultado, de 0 a 1, o `null` si no es un número que se pueda dibujar. */
export function alturaDe({ minimo, maximo, logaritmica }: Escala, resultado: number): number | null {
  if (!Number.isFinite(resultado) || (logaritmica && resultado <= 0)) return null;
  const medir = logaritmica ? Math.log : (valor: number) => valor;
  const alto = medir(maximo) - medir(minimo);
  const parte = alto === 0 ? 0 : (medir(resultado) - medir(minimo)) / alto;
  return Math.min(1, Math.max(0, parte));
}
