/** El union-find del capítulo, paso a paso como en `conjuntos.hpp`, y lo que se ve al mirarlo. */
export interface Conjuntos {
  /** De quién cuelga cada uno. El jefe de un grupo se apunta a sí mismo. */
  readonly padre: readonly number[];
  readonly rango: readonly number[];
}

export const sueltos = (cuantos: number): Conjuntos => ({
  padre: Array.from({ length: cuantos }, (_, quien) => quien),
  rango: Array.from({ length: cuantos }, () => 0),
});

/** Por dónde se sube desde un elemento: él, del que cuelga, y así hasta el jefe. */
export function caminoDe(padre: readonly number[], desde: number): readonly number[] {
  const camino = [desde];
  let aqui = desde;
  // Con un ciclo no se acabaría nunca. Ningún paso lo hace, y esto lo comprueba un invariante.
  while (camino.length <= padre.length) {
    const arriba = padre[aqui] ?? aqui;
    if (arriba === aqui) break;
    camino.push(arriba);
    aqui = arriba;
  }
  return camino;
}

export const jefeDe = (padre: readonly number[], quien: number): number =>
  caminoDe(padre, quien).at(-1) ?? quien;

export const profundidadDe = (padre: readonly number[], quien: number): number =>
  caminoDe(padre, quien).length - 1;

/** Los enlaces que hay desde el que está más abajo hasta su jefe. */
export const alturaDe = (padre: readonly number[]): number =>
  Math.max(0, ...padre.map((_, quien) => profundidadDe(padre, quien)));

export const grupoDe = (padre: readonly number[], jefe: number): readonly number[] =>
  padre.flatMap((_, quien) => (jefeDe(padre, quien) === jefe ? [quien] : []));

/** A quiénes del camino les cambia el enlace si se aplana: a todos menos al jefe y al que ya colgaba de él. */
export const losQueSeAplanan = (camino: readonly number[]): readonly number[] => camino.slice(0, -2);

export function aplanar(padre: readonly number[], camino: readonly number[]): readonly number[] {
  const jefe = camino.at(-1);
  const cambian = new Set(losQueSeAplanan(camino));
  return padre.map((de, quien) => (jefe !== undefined && cambian.has(quien) ? jefe : de));
}

/** Por qué cuelga uno del otro: porque no se mira nada, porque tiene menos rango o porque tenían el mismo. */
export type Motivo = 'sin-mirar' | 'menos-rango' | 'empate';

export interface Union {
  readonly conjuntos: Conjuntos;
  /** El jefe que deja de serlo. */
  readonly quien: number;
  /** El que se queda de jefe de los dos grupos. */
  readonly de: number;
  readonly motivo: Motivo;
}

/** Junta los grupos de dos jefes distintos. El primero cuelga del segundo, salvo que el rango diga lo contrario. */
export function colgar({ padre, rango }: Conjuntos, uno: number, otro: number, porRango: boolean): Union {
  const [suyo, delOtro] = [rango[uno] ?? 0, rango[otro] ?? 0];
  const [quien, de] = porRango && suyo > delOtro ? [otro, uno] : [uno, otro];
  return {
    conjuntos: {
      padre: padre.map((antes, lugar) => (lugar === quien ? de : antes)),
      rango: rango.map((antes, lugar) => (lugar === de && suyo === delOtro ? antes + 1 : antes)),
    },
    quien,
    de,
    motivo: !porRango ? 'sin-mirar' : suyo === delOtro ? 'empate' : 'menos-rango',
  };
}
