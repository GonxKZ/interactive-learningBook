/**
 * Los renglones de un letrero se leen a la vez.
 *
 * En perspectiva, el renglón de arriba se ve algo más pequeño que el de abajo. Si cada uno saliera cuando le toca, en
 * algunas ventanas se leerían el tercero y el cuarto sin los dos primeros. Van juntos los que están en la misma cara con el
 * mismo cuerpo, y salen cuando el más pequeño se puede leer. La estampa y el motor hacen esta misma cuenta.
 */
import { por, resta, suma } from '../montaje/algebra.ts';
import type { Impreso, V3 } from '../montaje/montaje.ts';
import { envolvente } from './geometria.ts';
import type { Punto } from './geometria.ts';
import { tamanoDeLetra } from './letra.ts';

/**
 * Dónde están los textos del borde de su grupo, desde el centro de un texto: hacia la derecha y hacia abajo, en las medidas
 * de la pieza. El más pequeño de los que se leen a la vez es uno de ellos.
 */
export type Alcance = readonly Punto[];

/** Los que caben en el borde. Una tabla de hasta tres columnas, con casillas vacías o sin ellas, no pasa de seis. */
export const EN_EL_BORDE = 6;

/** El de un texto que se lee por su cuenta. */
export const SOLO: Alcance = [[0, 0]];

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
    const borde = bordeDe(grupo.map(({ en }) => en));
    for (const uno of grupo) {
      const [x, z] = uno.en;
      suyos.set(uno, borde.length === 0 ? SOLO : borde.map(([bx, bz]) => [bx - x, bz - z]));
    }
  }
  return impresos.map((uno) => suyos.get(uno) ?? SOLO);
}

/** Los del borde o, si son más de los que caben, las esquinas del rectángulo en el que están todos. */
function bordeDe(centros: readonly Punto[]): readonly Punto[] {
  const borde = envolvente(centros);
  if (borde.length <= EN_EL_BORDE) return borde;
  const [xs, zs] = [borde.map(([x]) => x), borde.map(([, z]) => z)];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
}

/** Los centros de los textos del borde, en el montaje. `derecha` y `abajo` miden uno. */
export function extremosDe(centro: V3, derecha: V3, abajo: V3, alcance: Alcance): readonly V3[] {
  return alcance.map(([x, z]) => suma(centro, suma(por(derecha, x), por(abajo, z))));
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
