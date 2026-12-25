/**
 * El circuito de unos productos, dibujado a su derecha: de cada uno sale un hilo hasta su Y, y todas van a una O. Un
 * producto que solo mira una entrada no necesita Y, y si no hay más que uno, no hace falta la O.
 */
import type { Producto } from '#dominio/circuitos/simplificar.ts';

/** Lo que mide un renglón de la lista de productos. */
export const RENGLON = 28;
const X = { y: 12, finDeLaY: 33, dobla: 46, o: 78, finDeLaO: 107, sale: 124 } as const;

export interface Trazado {
  readonly ancho: number;
  readonly alto: number;
  readonly hilos: readonly string[];
  readonly puertas: readonly { readonly clase: 'y' | 'o'; readonly x: number; readonly y: number }[];
}

export function trazar(productos: readonly Producto[]): Trazado {
  const cuantos = productos.length;
  const alturaDe = (lugar: number): number => (lugar + 0.5) * RENGLON;
  const medio = (cuantos * RENGLON) / 2;
  const puertas: Trazado['puertas'][number][] = [];
  const hilos: string[] = [];
  productos.forEach((producto, lugar) => {
    const y = alturaDe(lugar);
    const conY = producto.replaceAll('-', '').length > 1;
    if (conY) {
      puertas.push({ clase: 'y', x: X.y, y });
      hilos.push(`M0 ${y}H${X.y}`);
    }
    const desde = conY ? X.finDeLaY : 0;
    if (cuantos === 1) {
      hilos.push(`M${desde} ${y}H${X.sale}`);
      return;
    }
    // El de más afuera dobla más tarde: si no, cruzaría a los de dentro.
    const lejos = Math.abs(lugar - (cuantos - 1) / 2);
    const entra = medio + (lugar - (cuantos - 1) / 2) * (18 / cuantos);
    hilos.push(`M${desde} ${y}H${X.dobla + 7 * lejos}V${entra}H${X.o + 2}`);
  });
  if (cuantos > 1) {
    puertas.push({ clase: 'o', x: X.o, y: medio });
    hilos.push(`M${X.finDeLaO} ${medio}H${X.sale}`);
  }
  // Con uno solo queda sitio debajo para decir de qué está hecho.
  return { ancho: X.sale + 4, alto: Math.max(2, cuantos) * RENGLON, hilos, puertas };
}
