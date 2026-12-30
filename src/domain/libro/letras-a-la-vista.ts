/** Lo que hay escrito en un dibujo, tal como se ve: las líneas de los nombres no pueden pasarle por encima. */
import { envolvente } from '../grabado/geometria.ts';
import type { Punto } from '../grabado/geometria.ts';
import { tintaDe } from '../grabado/tinta.ts';
import { por, suma } from '../montaje/algebra.ts';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Solido, V3 } from '../montaje/montaje.ts';
import { altoDeLetra, daLaCara, letrerosDe } from './legible.ts';
import type { Letrero } from './legible.ts';
import { apartados, quienTapa } from './llamadas.ts';
import type { Mirada, Suelto } from './llamadas.ts';

/** Puntos de un texto, de lado a lado, en los que se mira si algo lo tapa. */
const DE_LADO_A_LADO = [0, -0.45, 0.45, -0.85, 0.85] as const;

/**
 * Un punto de la tinta de un letrero que se enseña a `veces` su tamaño: de lado a lado, de -1 a 1, y de lo más alto a lo más
 * bajo, de 0 a 1.
 */
function enLaTinta(
  { texto, letra, centro, derecha, abajo }: Letrero,
  veces: number,
): (x: number, y: number) => V3 {
  const { ancho, sube, baja } = tintaDe(texto, letra);
  // El letrero dice lo que ocupa el renglón, y la tinta va en las mismas medidas.
  const haciaElLado = por(derecha, (veces * ancho) / anchoDeLetra(texto, 1));
  const haciaAbajo = por(abajo, 2 * veces);
  return (x, y) => suma(centro, suma(por(haciaElLado, x), por(haciaAbajo, y * (sube + baja) - sube)));
}

/**
 * A cuántas veces su tamaño se enseña un letrero, por lo que mide su letra tal como se ve. Con `null`, es tan pequeño que no
 * se enseña.
 */
export type ComoSeEnsena = (mide: number, uno: Letrero) => number | null;

/** Lo que ocupa en la lámina cada texto que se ve, entero o en parte. */
export function letrasALaVista(
  solidos: readonly Solido[],
  despiece: number,
  mirada: Mirada,
  comoSeEnsena: ComoSeEnsena = () => 1,
): readonly Suelto[] {
  const { proyector } = mirada;
  const enSuSitio = apartados(solidos, despiece);
  const tapado = quienTapa(enSuSitio, mirada.ojo);
  return enSuSitio.flatMap((solido) =>
    letrerosDe([solido]).flatMap((uno): Suelto[] => {
      const veces = daLaCara(uno, mirada) ? comoSeEnsena(altoDeLetra(uno, mirada), uno) : null;
      if (veces === null) return [];
      const tinta = enLaTinta(uno, veces);
      if (DE_LADO_A_LADO.every((x) => tapado(tinta(x, 0.5), solido))) return [];
      const puntos = [tinta(-1, 0), tinta(1, 0), tinta(1, 1), tinta(-1, 1)].map((p) => proyector(p));
      if (puntos.some(({ fondo }) => fondo <= 0)) return [];
      const contorno = envolvente(puntos.map(({ x, y }): Punto => [x, y]));
      const [xs, ys] = [contorno.map((p) => p[0]), contorno.map((p) => p[1])];
      return [{ contorno, caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }];
    }),
  );
}
