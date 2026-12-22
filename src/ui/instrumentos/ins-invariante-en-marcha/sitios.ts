/** Dónde cae cada trozo del suelo y cuántas vueltas caben en la tabla. */
import type { Corte, Tira } from '#dominio/instrumentos/ins-invariante-en-marcha/suelo.ts';

interface Rectangulo {
  readonly left: string;
  readonly top: string;
  readonly width: string;
  readonly height: string;
}

const tanto = (parte: number, todo: number): string => `${(100 * parte) / todo}%`;

/** El sitio de un corte o de una tira, en tantos por ciento del suelo. */
export function trozo({ ancho, alto }: Pick<Tira, 'ancho' | 'alto'>, pedazo: Tira | Corte): Rectangulo {
  const medidas =
    'lado' in pedazo
      ? {
          ancho: pedazo.hacia === 'derecha' ? pedazo.lado * pedazo.cuantos : pedazo.lado,
          alto: pedazo.hacia === 'abajo' ? pedazo.lado * pedazo.cuantos : pedazo.lado,
        }
      : pedazo;
  return {
    left: tanto(pedazo.x, ancho),
    top: tanto(pedazo.y, alto),
    width: tanto(medidas.ancho, ancho),
    height: tanto(medidas.alto, alto),
  };
}

/** Las vueltas que caben sin que la tabla crezca más que la página. */
export const FILAS = 6;

/** La primera vuelta que se lee. Las de antes no caben. */
export const primeraALaVista = (vueltas: number): number => Math.max(0, vueltas - FILAS);
