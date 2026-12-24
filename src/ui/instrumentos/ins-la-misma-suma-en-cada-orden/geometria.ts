/** Dónde va cada cosa en el dibujo de la suma. Las alturas y los anchos van de 0 a 1. */
import { hayAlgoEn, PASOS } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import type { Estado, Manera, Punto } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/lectura.ts';
import { numero } from '#dominio/instrumentos/ins-la-misma-suma-en-cada-orden/piezas.ts';

/* — Los totales ———————————————————————————————————————————————————————————— */

/** Los números están entre 0 y 1, así que la suma es más o menos la mitad de los que hay. Con un poco de aire encima. */
const topeDe = (cuantos: number): number => (cuantos / 2) * 1.04;

/** Por parejas, al acabar una tanda solo pueden tener algo los grupos en los que cabe la tanda entera. */
export const seDibuja = ({ manera, cuantos }: Estado, cual: number): boolean =>
  manera !== 'parejas' || 2 ** cual >= cuantos / PASOS;

const rotuloDe = (manera: Manera, cual: number): string => {
  switch (manera) {
    case 'en-orden':
      return 'total';
    case 'carriles':
      return String(cual);
    case 'trozos':
      return String(cual + 1);
    case 'parejas':
      return numero(2 ** cual / 1e6 >= 1 ? Math.trunc(2 ** cual / 1e6) : 2 ** cual / 1e6);
  }
};

export interface Columna {
  readonly cual: number;
  readonly rotulo: string;
  readonly alto: number;
}

export const columnasDe = (estado: Estado): readonly Columna[] =>
  estado.totales.flatMap((total, cual) =>
    seDibuja(estado, cual)
      ? [
          {
            cual,
            rotulo: rotuloDe(estado.manera, cual),
            alto: hayAlgoEn(estado, cual) ? total / topeDe(estado.cuantos) : 0,
          },
        ]
      : [],
  );

export interface Escalon {
  readonly desde: number;
  readonly hasta: number;
  /** Lo que hay de un `float` al siguiente entre esos dos totales. */
  readonly salto: number;
  /** Dónde empieza y dónde acaba en el dibujo. */
  readonly bajo: number;
  readonly alto: number;
}

/** Los tres escalones más altos. Con 24 cifras, entre un número y su doble hay 2^23 `float`. */
export const escalonesDe = (cuantos: number): readonly Escalon[] =>
  [4, 8, 16].map((partes) => {
    const desde = cuantos / partes;
    const tope = topeDe(cuantos);
    return { desde, hasta: 2 * desde, salto: desde / 2 ** 23, bajo: desde / tope, alto: (2 * desde) / tope };
  });

/* — La curva ———————————————————————————————————————————————————————————————— */

export interface Escala {
  readonly de: number;
  readonly a: number;
  /** Los números que se escriben a la izquierda. */
  readonly rayas: readonly number[];
}

/** Lo que llega a equivocarse cada manera con la lista del capítulo, en números redondos. */
const ESCALAS: Readonly<Record<Manera, Escala>> = {
  'en-orden': { de: -250, a: 1250, rayas: [0, 500, 1000] },
  carriles: { de: -60, a: 60, rayas: [-50, 0, 50] },
  trozos: { de: -60, a: 60, rayas: [-50, 0, 50] },
  parejas: { de: -1.2, a: 1.2, rayas: [-1, 0, 1] },
};

/** La misma para todas las historias que se ven juntas: si no, no se podrían comparar. */
export const escalaDe = (maneras: readonly [Manera, ...Manera[]]): Escala =>
  maneras
    .map((manera) => ESCALAS[manera])
    .reduce((ancha, otra) => (otra.a - otra.de > ancha.a - ancha.de ? otra : ancha));

export const alturaDe = (error: number, { de, a }: Escala): number => (error - de) / (a - de);

export interface Lugar {
  readonly x: number;
  readonly y: number;
}

export const trazoDe = (historia: readonly Punto[], cuantos: number, escala: Escala): readonly Lugar[] =>
  historia.map(({ sumados, error }) => ({ x: sumados / cuantos, y: alturaDe(error, escala) }));
