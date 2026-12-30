/** Los dibujos de quién lee y cuándo, escritos como en el programa del capítulo, y a quién hay que esperar. */

/** Una lectura, con sus dos extremos dentro. `hasta` es `null` si al acabar el dibujo no ha terminado. */
export interface Lectura {
  readonly id: string;
  readonly quien: string;
  readonly desde: number;
  readonly hasta: number | null;
}

export type NombreDeDibujo = 'capitulo' | 'ejercicio' | 'sin-parar';

interface Dibujo {
  readonly rotulo: string;
  readonly lineas: readonly (readonly [quien: string, linea: string])[];
}

export const DIBUJOS: Readonly<Record<NombreDeDibujo, Dibujo>> = {
  capitulo: {
    rotulo: 'El del capítulo',
    lineas: [
      ['Ana', '..[=====]......[====]..'],
      ['Blas', '[==].....[==]..........'],
      ['Carla', '....[============].....'],
      ['Diego', '..........[====].......'],
    ],
  },
  ejercicio: {
    rotulo: 'El del ejercicio',
    lineas: [
      ['Eva', '[==]....[==========]...'],
      ['Fran', '......[====].....[===].'],
      ['Gala', '.[==========]..........'],
      ['Hugo', '..........[======].....'],
    ],
  },
  'sin-parar': {
    rotulo: 'Uno en el que no paran de llegar',
    lineas: [
      ['Ana', '[======]..[=====]..[==='],
      ['Blas', '..[=====]....[======]..'],
      ['Carla', '.....[====]....[====]..'],
      ['Diego', '...[====]..[====]..[==='],
    ],
  },
};

/** Los instantes que caben en un dibujo. */
export const INSTANTES = 23;

const sitiosDe = (linea: string, letra: string): readonly number[] =>
  Array.from(linea).flatMap((otra, instante) => (otra === letra ? [instante] : []));

export const lecturasDe = (dibujo: NombreDeDibujo): readonly Lectura[] =>
  DIBUJOS[dibujo].lineas.flatMap(([quien, linea]) => {
    const acaban = sitiosDe(linea, ']');
    return sitiosDe(linea, '[').map((desde, cual) => ({
      ...{ id: `lectura-${quien.toLowerCase()}-${desde}`, quien, desde },
      hasta: acaban[cual] ?? null,
    }));
  });

/** Si estaba empezada y sin acabar en ese instante. Los dos extremos cuentan, como en `a_quien_se_espera`. */
export const estabaEn = ({ desde, hasta }: Lectura, instante: number): boolean =>
  desde <= instante && (hasta === null || instante <= hasta);

/** Si ha acabado, contando con lo que ocurre en ese mismo instante. */
export const haAcabado = ({ hasta }: Lectura, ahora: number): boolean => hasta !== null && hasta <= ahora;

export const estaDentro = (lectura: Lectura, ahora: number): boolean =>
  lectura.desde <= ahora && !haAcabado(lectura, ahora);
