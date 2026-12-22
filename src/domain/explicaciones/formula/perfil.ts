/**
 * Qué le pasa al resultado al recorrer un símbolo con los demás quietos. Todos los perfiles de una fórmula se
 * dibujan con la misma escala: así se ve de un vistazo qué símbolo manda, y el punto en el que se está queda a
 * la misma altura en todos.
 */
import type { Ecuacion } from '../ecuacion.ts';
import { ajustarAlPaso, recorridoDe } from './recorrido.ts';

export type Valores = Readonly<Record<string, number>>;

export interface Perfil {
  readonly id: string;
  /** Las paradas del símbolo, siempre las mismas. El valor inicial y el del ejemplo están entre ellas. */
  readonly recorrido: readonly number[];
  /** El resultado en cada parada. No siempre es un número: al dividir por cero no lo hay. */
  readonly resultados: readonly number[];
  /** Si una línea entre las paradas cuenta la verdad. */
  readonly seDibuja: boolean;
}

export interface Escala {
  readonly minimo: number;
  readonly maximo: number;
  /**
   * Con un número, la escala va de diez en diez a partir de esa cantidad, y hacia abajo para los negativos. Hace
   * falta cuando lo grande es tan grande que de lo demás no se vería nada.
   */
  readonly desde: number | null;
}

export const inicialesDe = ({ simbolos }: Pick<Ecuacion, 'simbolos'>): Valores =>
  Object.fromEntries(simbolos.map(({ id, inicial }) => [id, inicial]));

/** Dónde se mira entre dos paradas. Sin partes redondas, para no caer siempre en el mismo sitio de algo que se repite. */
const ENTRE_PARADAS = [0.23, 0.52, 0.81];

/**
 * Si unir las paradas con una línea cuenta lo que pasa entre ellas. Un resto o un seno que da muchas vueltas de una
 * parada a la siguiente saldría como un dibujo que no existe.
 */
function sePuedeDibujar(
  recorrido: readonly number[],
  resultados: readonly number[],
  enMedio: (valor: number) => { readonly valor: number; readonly resultado: number },
): boolean {
  const finitos = resultados.filter(Number.isFinite);
  const alto = Math.max(...finitos) - Math.min(...finitos);
  const fallos = recorrido.slice(1).filter((hasta, lugar) => {
    const desde = recorrido[lugar] ?? hasta;
    const [uno = NaN, otro = NaN] = [resultados[lugar], resultados[lugar + 1]];
    return ENTRE_PARADAS.some((parte) => {
      const { valor, resultado } = enMedio(desde + (hasta - desde) * parte);
      return (
        valor > desde &&
        valor < hasta &&
        (resultado > Math.max(uno, otro) + alto / 10 || resultado < Math.min(uno, otro) - alto / 10)
      );
    });
  });
  // Un pico entre dos paradas puede ser de verdad. Muchos, no.
  return fallos.length <= recorrido.length / 20;
}

export function perfilesDe(
  { simbolos, calcular, ejemplo }: Pick<Ecuacion, 'simbolos' | 'calcular' | 'ejemplo'>,
  valores: Valores,
): readonly Perfil[] {
  return simbolos.map((simbolo) => {
    const { id, inicial } = simbolo;
    const con = (valor: number): number => calcular({ ...valores, [id]: valor });
    const recorrido = recorridoDe(simbolo, [inicial, ejemplo.valores[id] ?? inicial]);
    const resultados = recorrido.map(con);
    const seDibuja = sePuedeDibujar(recorrido, resultados, (cerca) => {
      const valor = ajustarAlPaso(simbolo, cerca);
      return { valor, resultado: con(valor) };
    });
    return { id, recorrido, resultados, seDibuja };
  });
}

export function escalaDe(perfiles: readonly Perfil[]): Escala {
  // De las curvas que no se dibujan no hay nada que comparar.
  const dibujados = perfiles.filter(({ seDibuja }) => seDibuja);
  const todos = (dibujados.length > 0 ? dibujados : perfiles).flatMap(({ resultados }) =>
    resultados.filter(Number.isFinite),
  );
  const tamanos = todos.map(Math.abs).filter((tamano) => tamano > 0);
  const mayor = tamanos.reduce((uno, otro) => Math.max(uno, otro), 0);
  if (mayor === 0) return { minimo: 0, maximo: 1, desde: null };
  const minimo = todos.reduce((uno, otro) => Math.min(uno, otro), Infinity);
  const maximo = todos.reduce((uno, otro) => Math.max(uno, otro), -Infinity);
  // Lo que no llega a una centésima de lo más grande se queda pegado al cero y no se distingue.
  const aplastados = tamanos.filter((tamano) => tamano < mayor / 100).length;
  if (aplastados > tamanos.length / 3)
    return { minimo, maximo, desde: tamanos.reduce((uno, otro) => Math.min(uno, otro), Infinity) };
  // Si no hay negativos, la escala sale de cero: la mitad de alto es la mitad de cantidad.
  return { minimo: Math.min(0, minimo), maximo: Math.max(0, maximo), desde: null };
}

/** A qué altura queda un resultado, de 0 a 1, o `null` si no es un número que se pueda dibujar. */
export function alturaDe({ minimo, maximo, desde }: Escala, resultado: number): number | null {
  if (!Number.isFinite(resultado)) return null;
  const medir = (valor: number): number =>
    desde === null
      ? valor
      : valor === 0
        ? 0
        : Math.sign(valor) * (1 + Math.max(0, Math.log10(Math.abs(valor) / desde)));
  const alto = medir(maximo) - medir(minimo);
  const parte = alto === 0 ? 0 : (medir(resultado) - medir(minimo)) / alto;
  return Math.min(1, Math.max(0, parte));
}
