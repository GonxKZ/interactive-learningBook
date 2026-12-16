/**
 * La gráfica de obras por año: qué cuenta cada columna, qué años hay bajo el dedo y dónde van las
 * marcas de los ejes. Los años van en un eje lineal; cuando no caben de uno en uno, cada columna junta
 * `grupo` años seguidos, empezando en un múltiplo de `grupo` para que las décadas caigan donde se esperan.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';

export interface Columna extends Intervalo {
  /** Obras de toda la biblioteca publicadas por primera vez en esos años. */
  readonly total: number;
  /** Las que, además, pasan el resto del filtro. */
  readonly filtradas: number;
}

/** `total[k]` y `filtradas[k]` son las obras del año `anios.desde + k`. */
export function columnas(
  total: ArrayLike<number>,
  filtradas: ArrayLike<number>,
  anios: Intervalo,
  grupo: number,
): readonly Columna[] {
  const primera = Math.floor(anios.desde / grupo) * grupo;
  const cuantas = Math.floor(anios.hasta / grupo) - Math.floor(anios.desde / grupo) + 1;
  return Array.from({ length: cuantas }, (_, k) => {
    const desde = primera + k * grupo;
    let enTotal = 0;
    let enFiltradas = 0;
    for (let anio = Math.max(desde, anios.desde); anio < desde + grupo && anio <= anios.hasta; anio += 1) {
      enTotal += total[anio - anios.desde] ?? 0;
      enFiltradas += filtradas[anio - anios.desde] ?? 0;
    }
    return { desde, hasta: desde + grupo - 1, total: enTotal, filtradas: enFiltradas };
  });
}

/** Los años de la columna que hay en `x`, contando desde el borde izquierdo de una gráfica de `ancho`. */
export function anioEn(x: number, ancho: number, grupos: readonly Intervalo[]): Intervalo | null {
  const lugar = Math.floor((x / ancho) * grupos.length);
  const columna = grupos[Math.max(0, Math.min(grupos.length - 1, lugar))];
  return columna === undefined ? null : { desde: columna.desde, hasta: columna.hasta };
}

/** Qué parte del ancho, de 0 a 1, ocupan las columnas que tocan esos años. */
export function tramoDe(anios: Intervalo, grupos: readonly Intervalo[]): { inicio: number; fin: number } {
  const primera = grupos.findIndex(({ hasta }) => hasta >= anios.desde);
  const ultima = grupos.findLastIndex(({ desde }) => desde <= anios.hasta);
  return {
    inicio: (primera === -1 ? grupos.length : primera) / grupos.length,
    fin: (ultima + 1) / grupos.length,
  };
}

/** Pocas marcas redondas (1, 2 o 5 por una potencia de diez) para el eje de obras, sin pasar del máximo. */
export function marcasVerticales(maximo: number): readonly number[] {
  if (maximo < 1) return [];
  const potencia = 10 ** Math.max(0, Math.floor(Math.log10(maximo)) - 1);
  const paso =
    [1, 2, 5, 10, 20, 50].map((factor) => factor * potencia).find((uno) => maximo / uno < 5) ?? 50 * potencia;
  return Array.from({ length: Math.floor(maximo / paso) }, (_, k) => (k + 1) * paso);
}

/** Los años múltiplos de `cada` que caen en la gráfica, con el lugar de su centro, de 0 a 1. */
export function marcasDeAnios(
  grupos: readonly Intervalo[],
  cada: number,
): readonly { readonly anio: number; readonly lugar: number }[] {
  const primera = grupos[0];
  const ultima = grupos.at(-1);
  if (primera === undefined || ultima === undefined) return [];
  const anchura = ultima.hasta - primera.desde + 1;
  const marcas: { anio: number; lugar: number }[] = [];
  for (let anio = Math.ceil(primera.desde / cada) * cada; anio <= ultima.hasta; anio += cada) {
    marcas.push({ anio, lugar: (anio - primera.desde + 0.5) / anchura });
  }
  return marcas;
}
