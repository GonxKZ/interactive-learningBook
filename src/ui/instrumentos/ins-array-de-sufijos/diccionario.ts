/** Las zonas de la lista, lo que se acaba de comparar y los saltos que da la lectura por el texto. */
import { comparar } from '#dominio/instrumentos/ins-array-de-sufijos/finales.ts';
import { comoVa } from '#dominio/instrumentos/ins-array-de-sufijos/filas.ts';
import type { Como } from '#dominio/instrumentos/ins-array-de-sufijos/filas.ts';
import type { Estado } from '#dominio/instrumentos/ins-array-de-sufijos/motor.ts';

/** Filas seguidas de las que se sabe lo mismo, sin contar `hasta`. */
export interface Zona {
  readonly como: Como;
  readonly desde: number;
  readonly hasta: number;
}

export const zonasDe = (estado: Estado): readonly Zona[] =>
  estado.sa.reduce<readonly Zona[]>((zonas, _, fila) => {
    const como = comoVa(estado, fila);
    const ultima = zonas.at(-1);
    return ultima?.como === como
      ? [...zonas.slice(0, -1), { ...ultima, hasta: fila + 1 }]
      : [...zonas, { como, desde: fila, hasta: fila + 1 }];
  }, []);

/** La fila que se acaba de mirar: dónde empieza en el texto, cuántas letras coinciden y si hay una que no. */
export interface Comparada {
  readonly fila: number;
  readonly sitio: number;
  readonly iguales: number;
  readonly decide: boolean;
}

export function laUltima({ texto, patron, sa, miradas }: Estado): Comparada | null {
  const fila = miradas.at(-1);
  const sitio = fila === undefined ? undefined : sa[fila];
  if (fila === undefined || sitio === undefined) return null;
  const final = texto.slice(sitio);
  const { orden, letras } = comparar(final, patron);
  // Un final que se acaba antes que el patrón no llega a tener una letra distinta.
  const decide = orden !== 'empieza' && final.charAt(letras - 1) !== patron.charAt(letras - 1);
  return { fila, sitio, iguales: letras - (decide ? 1 : 0), decide };
}

/** Cómo sale una letra que está `lejos` de donde empieza la comparación. */
export const queLetra = ({ iguales, decide }: Comparada, lejos: number): 'igual' | 'distinta' | undefined =>
  lejos >= 0 && lejos < iguales ? 'igual' : decide && lejos === iguales ? 'distinta' : undefined;

/** Dónde se ha leído del texto, en orden. */
export const lecturas = ({ sa, miradas }: Estado): readonly number[] =>
  miradas.flatMap((fila) => sa[fila] ?? []);

/** Un arco de un sitio a otro. A lo ancho se cuenta en letras y a lo alto, de 0 a 1, más alto cuanto más lejos. */
export function arco(de: number, a: number, letras: number): string {
  const sube = 1 - 1.25 * (Math.abs(a - de) / Math.max(1, letras - 1));
  const y = Math.round(sube * 1000) / 1000;
  return `M${de + 0.5} 1C${de + 0.5} ${y} ${a + 0.5} ${y} ${a + 0.5} 1`;
}
