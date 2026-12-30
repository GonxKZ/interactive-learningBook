/**
 * Las líneas de `golpes`, una por fila y siempre en la misma, y lo que pone en ellas después de cada pase. Son las del
 * ejemplo `optimizacion/pases`, y una prueba comprueba que siguen siendo iguales.
 */
export const MOMENTOS = ['antes', 'constantes', 'valores', 'bucles', 'muertas', 'caminos'] as const;
export type Momento = (typeof MOMENTOS)[number];

/** Las instrucciones que se ejecutan con mil golpes de fuerza 7. */
export const EJECUTADAS: Readonly<Record<Momento, number>> = {
  antes: 14011,
  constantes: 14006,
  valores: 11005,
  bucles: 10006,
  muertas: 8006,
  caminos: 8005,
};

export interface Fila {
  readonly id: string;
  /** Lo que pone y desde qué momento, contados desde 0. Delante del primero no está. */
  readonly pone: readonly (readonly [desde: number, texto: string])[];
  /** El último momento en el que está. */
  readonly hasta: number;
}

const FIN = MOMENTOS.length - 1;
const fila = (id: string, texto: string | Fila['pone'], hasta: number = FIN): Fila => ({
  id,
  pone: typeof texto === 'string' ? [[0, texto]] : texto,
  hasta,
});

/** Por bloques. Los nombres de los bloques no se cuentan como líneas. */
export const BLOQUES: readonly (readonly Fila[])[] = [
  [
    fila('nivel', 'nivel.1 = copia 1', 0),
    fila('extra', 'extra.1 = copia 0', 0),
    fila('compara', '%4 = mayor_e nivel.1, 5', 0),
    fila(
      'salta-entrada',
      [
        [0, 'si %4, si.1.cierto, si.1.fin'],
        [1, 'salta si.1.fin'],
      ],
      4,
    ),
  ],
  [fila('diez', 'extra.2 = copia 10', 0), fila('salta-diez', 'salta si.1.fin', 0)],
  [
    fila('phi-extra', 'extra.3 = phi entrada: extra.1, si.1.cierto: extra.2', 0),
    fila('total', 'total.1 = copia 0', 0),
    fila('cuenta', 'i.cuenta.1 = copia 0', 0),
    fila('limite', 'i.limite.1 = copia n.1', 1),
    fila('mitad-fuera', [[3, 'mitad.1 = div_e fuerza.1, 2']]),
    fila('entra', 'salta para.1.mira'),
  ],
  [
    fila('phi-total', [
      [0, 'total.2 = phi si.1.fin: total.1, para.1.vuelta: total.3'],
      [1, 'total.2 = phi si.1.fin: 0, para.1.vuelta: total.3'],
      [2, 'total.2 = phi si.1.fin: 0, para.1.vuelta: %16'],
      [5, 'total.2 = phi entrada: 0, para.1.vuelta: %16'],
    ]),
    fila('phi-cuenta', [
      [0, 'i.cuenta.2 = phi si.1.fin: i.cuenta.1, para.1.vuelta: i.cuenta.3'],
      [1, 'i.cuenta.2 = phi si.1.fin: 0, para.1.vuelta: i.cuenta.3'],
      [5, 'i.cuenta.2 = phi entrada: 0, para.1.vuelta: i.cuenta.3'],
    ]),
    fila('menor', [
      [0, '%8 = menor_e i.cuenta.2, i.limite.1'],
      [2, '%8 = menor_e i.cuenta.2, n.1'],
    ]),
    fila('sigue', 'si %8, para.1.vuelta, para.1.fin'),
  ],
  [
    fila('gasta', 'gasta @8'),
    fila('i', 'i.1 = copia i.cuenta.2', 1),
    fila('mitad', 'mitad.1 = div_e fuerza.1, 2', 2),
    fila(
      'resto',
      [
        [0, '%12 = mod_e i.1, 10'],
        [2, '%12 = mod_e i.cuenta.2, 10'],
      ],
      3,
    ),
    fila('critico', 'critico.1 = igual_e %12, 0', 3),
    fila('producto', '%13 = mul_e mitad.1, mitad.1 @11'),
    fila('suma', '%14 = suma_e total.2, %13 @11'),
    fila('otra-mitad', '%15 = div_e fuerza.1, 2', 1),
    fila('mas-mitad', [
      [0, '%16 = suma_e %14, %15 @11'],
      [2, '%16 = suma_e %14, mitad.1 @11'],
    ]),
    fila(
      'mas-extra',
      [
        [0, 'total.3 = suma_e %16, extra.3 @11'],
        [1, 'total.3 = suma_e %16, 0 @11'],
      ],
      1,
    ),
    fila('avanza', 'i.cuenta.3 = suma_e i.cuenta.2, 1'),
    fila('vuelve', 'salta para.1.mira'),
  ],
  [fila('devuelve', 'devuelve total.2')],
];

/** Los bloques que se repiten en cada golpe. */
export const EN_EL_BUCLE: readonly number[] = [3, 4];

/** Lo que pone una línea en un momento, o `null` si no está. */
export const loQuePone = ({ pone, hasta }: Fila, momento: number): string | null =>
  momento > hasta ? null : (pone.findLast(([desde]) => desde <= momento)?.[1] ?? null);

/** Las que había antes de un pase y ya no están. */
export const lasQueQuita = (pase: number): readonly Fila[] =>
  BLOQUES.flat().filter(({ hasta }) => hasta === pase - 1);

/** Cuántas líneas tiene la función en un momento. */
export const cuantas = (momento: number): number =>
  BLOQUES.flat().filter((una) => loQuePone(una, momento) !== null).length;
