/**
 * Los trazos de la gráfica, en un lienzo de 1000 por 1000 que se estira. Los usan la página al construirse y el
 * navegador al abrir una columna, así que lo impreso y lo que se mueve es el mismo dibujo.
 */
export const LIENZO = 1000;
const redondo = (valor: number): number => Math.round(valor * 10) / 10;

export interface PuntoEnElLienzo {
  readonly x: number;
  /** Las repeticiones, de menor a mayor, ya colocadas en el lienzo. */
  readonly medidas: readonly number[];
}

/** La altura de un valor: arriba es cero. */
export const alturaDe = (valor: number, tope: number): number => redondo(LIENZO * (1 - valor / tope));

/**
 * Las repeticiones de una columna. Cerrada, una encima de otra; abierta, de la menor a la mayor, separadas `paso`.
 * Un punto es una raya que no mide nada, con las puntas redondas.
 */
export function medidasEn({ x, medidas }: PuntoEnElLienzo, abierta: number, paso: number): string {
  const medio = (medidas.length - 1) / 2;
  return medidas.map((y, i) => `M${redondo(x + (i - medio) * paso * abierta)} ${y}h0`).join('');
}

export const rayaEntre = (x: number, desde: number, hasta: number): string =>
  `M${redondo(x)} ${desde}V${hasta}`;
export const puntoEn = (x: number, y: number): string => `M${redondo(x)} ${y}h0`;
export const lineaPor = (puntos: readonly (readonly [number, number])[]): string =>
  puntos.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${redondo(x)} ${y}`).join('');
