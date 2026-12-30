/**
 * Los renglones de un letrero se leen a la vez.
 *
 * En perspectiva, el renglón de arriba se ve algo más pequeño que el de abajo. Si cada uno saliera cuando le toca, en
 * algunas ventanas se leerían el tercero y el cuarto sin los dos primeros. Van juntos los que están en la misma cara con el
 * mismo cuerpo, y salen cuando el más pequeño se puede leer. La estampa y el motor hacen esta misma cuenta.
 */
import { por, resta, suma } from '../montaje/algebra.ts';
import type { Impreso, V3 } from '../montaje/montaje.ts';
import type { Punto } from './geometria.ts';
import { tamanoDeLetra } from './letra.ts';

/**
 * Hasta dónde llegan los que se leen con un texto, desde el centro de ese texto: hacia la izquierda, hacia la derecha,
 * hacia arriba y hacia abajo. En las medidas de la pieza.
 */
export type Alcance = readonly [x0: number, x1: number, z0: number, z1: number];

const SOLO: Alcance = [0, 0, 0, 0];

/** El alcance de cada texto de una pieza. `caraDe` dice en qué cara está cada uno, si la pieza es una hoja doblada. */
export function alcances(
  impresos: readonly Impreso[],
  caraDe: (impreso: Impreso) => string = () => '',
): readonly Alcance[] {
  const grupos = Map.groupBy(
    impresos.filter(({ texto }) => texto.trim() !== ''),
    (uno) => `${uno.cuerpo.toFixed(4)} ${caraDe(uno)}`,
  );
  const suyos = new Map<Impreso, Alcance>();
  for (const grupo of grupos.values()) {
    const [xs, zs] = [grupo.map(({ en }) => en[0]), grupo.map(({ en }) => en[1])];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (const uno of grupo) {
      const [x, z] = uno.en;
      suyos.set(uno, [x0 - x, x1 - x, z0 - z, z1 - z]);
    }
  }
  return impresos.map((uno) => suyos.get(uno) ?? SOLO);
}

/**
 * Los centros de las cuatro esquinas del grupo, o de menos si es una fila, una columna o un texto solo: el más pequeño es
 * uno de ellos. `derecha` y `abajo` miden uno.
 */
export function extremosDe(centro: V3, derecha: V3, abajo: V3, [x0, x1, z0, z1]: Alcance): readonly V3[] {
  const [xs, zs] = [new Set([x0, x1]), new Set([z0, z1])];
  return [...xs].flatMap((x) => [...zs].map((z) => suma(centro, suma(por(derecha, x), por(abajo, z)))));
}

/** Un texto en su sitio, con los que se leen con él. */
export interface EnRenglones {
  readonly extremos: readonly V3[];
  /** A lo largo del renglón. */
  readonly derecha: V3;
  /** De la mitad del renglón a su borde de abajo. */
  readonly medio: V3;
}

/**
 * Lo que mide la letra más pequeña de las que se leen a la vez, tal como se ve: tumbada o de lado mide menos. `ver` lleva
 * un punto a la imagen, o a `null` si queda detrás de quien mira.
 */
export function altoDeLosRenglones(
  ver: (p: V3) => Punto | null,
  { extremos, derecha, medio }: EnRenglones,
): number {
  const altos = extremos.flatMap((centro) => {
    const lado = (hacia: V3): Punto | null => {
      const [a, b] = [ver(suma(centro, hacia)), ver(resta(centro, hacia))];
      return a === null || b === null ? null : [a[0] - b[0], a[1] - b[1]];
    };
    const [aLoLargo, aLoAlto] = [lado(derecha), lado(medio)];
    if (aLoLargo === null || aLoAlto === null) return [];
    const largo = Math.hypot(...aLoLargo);
    return largo === 0 ? 0 : Math.abs(aLoLargo[0] * aLoAlto[1] - aLoLargo[1] * aLoAlto[0]) / largo;
  });
  return altos.length === 0 ? 0 : tamanoDeLetra(Math.min(...altos));
}
