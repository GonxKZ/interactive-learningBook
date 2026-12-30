/**
 * Dónde va cada cosa de un árbol. Cada operador cae justo encima de su sitio en la frase, y a la altura que le toca. El
 * ancho se cuenta en fichas de la frase, y el alto, en niveles.
 */
import type { Arbol } from '#dominio/instrumentos/ins-dos-arboles-para-una-frase/cuentas.ts';

export const xDelNumero = (lugar: number): number => 2 * lugar + 0.5;
export const xDelOperador = (operador: number): number => 2 * operador + 1.5;

export interface Nudo {
  readonly operador: number;
  readonly x: number;
  readonly hondo: number;
  readonly cuenta: Arbol;
}
/** Un trozo sin operador todavía: por encima de qué fichas está, y cuáles pueden ir en ese sitio. */
export interface Hueco {
  readonly hondo: number;
  readonly desde: number;
  readonly hasta: number;
  readonly caben: readonly { readonly operador: number; readonly x: number }[];
}
/** De una cuenta a uno de sus lados: sale a la altura de ella y baja hasta el suyo. */
export interface Rama {
  readonly desde: readonly [x: number, y: number];
  readonly hasta: readonly [x: number, y: number];
  /** La que sale, y si baja hasta la frase, a qué número. */
  readonly operador: number;
  readonly lado: 'izquierda' | 'derecha';
}
export interface Plano {
  readonly nudos: readonly Nudo[];
  readonly huecos: readonly Hueco[];
  readonly ramas: readonly Rama[];
}

/** El centro de lo que hay debajo de un lado, que es donde acaba su rama. */
const centroDe = (arbol: Arbol): number => {
  if (arbol.clase === 'numero') return xDelNumero(arbol.lugar);
  if (arbol.clase === 'cuenta') return xDelOperador(arbol.operador);
  return (xDelNumero(arbol.desde) + xDelNumero(arbol.hasta)) / 2;
};

export function planoDelArbol(arbol: Arbol, niveles: number, hondo = 0): Plano {
  if (arbol.clase === 'numero') return { nudos: [], huecos: [], ramas: [] };
  if (arbol.clase === 'abierto') {
    const { desde, hasta } = arbol;
    const caben = Array.from({ length: hasta - desde }, (_, i) => ({
      operador: desde + i,
      x: xDelOperador(desde + i),
    }));
    return { nudos: [], huecos: [{ hondo, desde, hasta, caben }], ramas: [] };
  }
  const { operador, izquierda, derecha } = arbol;
  const x = xDelOperador(operador);
  const lados = [
    { lado: 'izquierda', suyo: izquierda, plano: planoDelArbol(izquierda, niveles, hondo + 1) },
    { lado: 'derecha', suyo: derecha, plano: planoDelArbol(derecha, niveles, hondo + 1) },
  ] as const;
  return {
    nudos: [{ operador, x, hondo, cuenta: arbol }, ...lados.flatMap(({ plano }) => plano.nudos)],
    huecos: lados.flatMap(({ plano }) => plano.huecos),
    ramas: [
      ...lados.map(({ lado, suyo }): Rama => ({
        desde: [x, hondo],
        hasta: [centroDe(suyo), suyo.clase === 'numero' ? niveles : hondo + 1],
        operador,
        lado,
      })),
      ...lados.flatMap(({ plano }) => plano.ramas),
    ],
  };
}
