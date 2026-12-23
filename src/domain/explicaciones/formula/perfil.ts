/**
 * Qué le pasa al resultado al recorrer un símbolo con los demás quietos. Todos los perfiles de una fórmula se
 * dibujan con la misma escala: así se ve de un vistazo qué símbolo manda, y el punto en el que se está queda a
 * la misma altura en todos.
 */
import type { Ecuacion } from '../ecuacion.ts';
import { pasoDe, recorridoDe, sitioDe, valorDe } from './recorrido.ts';

export type Valores = Readonly<Record<string, number>>;

export interface Perfil {
  readonly id: string;
  /** Los valores con los que se dibuja la curva, siempre los mismos. */
  readonly recorrido: readonly number[];
  /** En qué parte de la tira cae cada uno, de 0 a 1. */
  readonly sitios: readonly number[];
  /** El resultado en cada uno. No siempre es un número: al dividir por cero no lo hay. */
  readonly resultados: readonly number[];
  /** Si una línea entre esos valores cuenta la verdad. */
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

/** Dónde se mira entre dos valores. Sin partes redondas, para no caer siempre en el mismo sitio de algo que se repite. */
const ENTRE_DOS = [0.23, 0.52, 0.81];

/**
 * Si unir los valores con una línea cuenta lo que pasa entre ellos. Un resto o un seno que da muchas vueltas de uno al
 * siguiente saldría como un dibujo que no existe.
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
    return ENTRE_DOS.some((parte) => {
      const { valor, resultado } = enMedio(desde + (hasta - desde) * parte);
      return (
        valor > desde &&
        valor < hasta &&
        (resultado > Math.max(uno, otro) + alto / 10 || resultado < Math.min(uno, otro) - alto / 10)
      );
    });
  });
  // Un pico entre dos valores puede ser de verdad. Muchos, no.
  return fallos.length <= recorrido.length / 20;
}

export function perfilesDe(
  { simbolos, calcular }: Pick<Ecuacion, 'simbolos' | 'calcular'>,
  valores: Valores,
): readonly Perfil[] {
  return simbolos.map((simbolo) => {
    const { id } = simbolo;
    const con = (valor: number): number => calcular({ ...valores, [id]: valor });
    const recorrido = recorridoDe(simbolo);
    const resultados = recorrido.map(con);
    const seDibuja = sePuedeDibujar(recorrido, resultados, (cerca) => {
      const valor = valorDe(simbolo, pasoDe(simbolo, cerca));
      return { valor, resultado: con(valor) };
    });
    return { id, recorrido, sitios: recorrido.map((valor) => sitioDe(simbolo, valor)), resultados, seDibuja };
  });
}

/**
 * La escala que comparten las curvas. Si va de diez en diez lo dice la fórmula, y no cambia al mover un símbolo: si no,
 * las curvas cambiarían de forma sin que el resultado hubiera cambiado de manera de crecer.
 */
export function escalaDe(
  perfiles: readonly Perfil[],
  { escala = 'lineal' }: Pick<Ecuacion['resultado'], 'escala'>,
): Escala {
  // De las curvas que no se dibujan no hay nada que comparar.
  const dibujados = perfiles.filter(({ seDibuja }) => seDibuja);
  const todos = (dibujados.length > 0 ? dibujados : perfiles).flatMap(({ resultados }) =>
    resultados.filter(Number.isFinite),
  );
  const tamanos = todos.map(Math.abs).filter((tamano) => tamano > 0);
  if (tamanos.length === 0) return { minimo: 0, maximo: 1, desde: null };
  const minimo = todos.reduce((uno, otro) => Math.min(uno, otro), Infinity);
  const maximo = todos.reduce((uno, otro) => Math.max(uno, otro), -Infinity);
  if (escala === 'logaritmica')
    return { minimo, maximo, desde: tamanos.reduce((uno, otro) => Math.min(uno, otro), Infinity) };
  // Si no hay negativos, la escala sale de cero: la mitad de alto es la mitad de cantidad.
  return { minimo: Math.min(0, minimo), maximo: Math.max(0, maximo), desde: null };
}

/** Más rayas a lo alto no se distinguen. */
const RAYAS = 6;

export interface RayasDeAltura {
  /** Cuántas veces crece el resultado de una raya a la siguiente, en potencias de diez. */
  readonly ordenes: number;
  readonly alturas: readonly number[];
}

/** Las rayas de una escala que va de diez en diez, para que se vea que va así. `null` si no va. */
export function rayasDeAltura(escala: Escala): RayasDeAltura | null {
  const { minimo, maximo, desde } = escala;
  if (desde === null) return null;
  const mayor = Math.max(Math.abs(minimo), Math.abs(maximo));
  const [abajo, arriba] = [Math.ceil(Math.log10(desde)), Math.floor(Math.log10(mayor))];
  const ordenes = [1, 2, 5, 10, 20, 50, 100].find((salto) => (arriba - abajo) / salto < RAYAS) ?? 200;
  const primera = Math.ceil(abajo / ordenes) * ordenes;
  const potencias = Array.from(
    { length: Math.max(0, Math.floor((arriba - primera) / ordenes) + 1) },
    (_, lugar) => 10 ** (primera + lugar * ordenes),
  );
  const alturas = [...potencias.map((una) => -una).reverse(), ...potencias]
    .filter((una) => una >= minimo && una <= maximo)
    .map((una) => alturaDe(escala, una) ?? 0);
  return { ordenes, alturas };
}

/** Entre qué dos resultados se mueve una curva, y si va de uno a otro sin pasarse por el camino. */
export function alcanceDe({ resultados }: Perfil): {
  readonly de: number;
  readonly a: number;
  readonly sinVolver: boolean;
} {
  const suyos = resultados.filter((uno) => !Number.isNaN(uno));
  const [primero = NaN, ultimo = NaN] = [suyos[0], suyos.at(-1)];
  const minimo = suyos.reduce((uno, otro) => Math.min(uno, otro), Infinity);
  const maximo = suyos.reduce((uno, otro) => Math.max(uno, otro), -Infinity);
  const sinVolver = Math.min(primero, ultimo) === minimo && Math.max(primero, ultimo) === maximo;
  return sinVolver ? { de: primero, a: ultimo, sinVolver } : { de: minimo, a: maximo, sinVolver };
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
