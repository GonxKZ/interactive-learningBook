/** Dónde va cada cosa en los dibujos del cambio de base: la recta en la que se suman los pesos y la escalera de divisiones. */
import type { EstadoDeBase, Fila } from '#dominio/instrumentos/ins-cambio-de-base/estado.ts';

/**
 * De 0 a 1 en una recta que va del menor número con signo al primero que ya no cabe sin él. Es la misma con signo y sin
 * él, para que las dos lecturas de un byte se comparen a la misma escala.
 */
export function enLaRecta(numero: number, anchura: number): number {
  const mitad = 2 ** (anchura - 1);
  return (numero + mitad) / (3 * mitad);
}

/** Los números que se escriben debajo de la recta. */
export function marcasDe(anchura: number): readonly number[] {
  const mitad = 2 ** (anchura - 1);
  return [-mitad, 0, mitad, 2 * mitad];
}

export interface Salto {
  readonly lugar: number;
  /** De 0 a 1, por la izquierda. */
  readonly desde: number;
  readonly ancho: number;
  /** De 0 a 1. Crece con el salto, pero menos: el de uno también se ve. */
  readonly alto: number;
  readonly hacia: 'izquierda' | 'derecha';
}

/** Un salto por cada bit que está a 1, de lo que se llevaba sumado a lo que queda. */
export function saltosDe({ filas, anchura }: Pick<EstadoDeBase, 'filas' | 'anchura'>): readonly Salto[] {
  return filas
    .filter(({ cifra }) => cifra === 1)
    .map(({ lugar, entra, queda }) => {
      const [antes, ahora] = [enLaRecta(entra, anchura), enLaRecta(queda, anchura)];
      return {
        lugar,
        desde: Math.min(antes, ahora),
        ancho: Math.abs(ahora - antes),
        alto: Math.sqrt(Math.abs(queda - entra) / 2 ** (anchura - 1)),
        hacia: ahora < antes ? 'izquierda' : 'derecha',
      };
    });
}

/** Divisiones que hacen falta para llegar a cero. El cero también gasta una. */
export const divisionesDe = (patron: number): number => Math.max(1, patron.toString(2).length);

/** Lo que pesan los bits de un grupo que están a 1: «8 + 4 + 1». */
export function sumaDelGrupo({ cifra }: Pick<Fila, 'cifra'>): string {
  const pesos = [8, 4, 2, 1].filter((peso) => Math.floor(cifra / peso) % 2 === 1);
  return pesos.length === 0 ? '0' : pesos.join('+');
}
