/**
 * Dos placas del mismo tamaño. Lo que se puede contar va contado: una loseta son 32 KB de memoria, un bloque de cobre es una
 * cuenta por ciclo, una casilla de la ventana es una operación en marcha, y una ficha de pie son los treinta y dos hilos
 * de un grupo. Al faltar un dato, a la izquierda se busca otra operación del mismo hilo, y a la derecha entra otro grupo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly enciende:
    'nucleo/cache' | 'nucleo/reordenar' | 'sm/cache' | 'sm/registros' | 'sm/planificador' | null;
  /** El grupo que se está ejecutando y, si lo hay, el que se ha quedado esperando. */
  readonly corre: number;
  readonly espera: number | null;
}

export const REPOSO: Estado = { enciende: null, corre: 5, espera: null };

export const estadoDelPaso = pasosDe<Estado>({
  'un-dato-que-tarda': [
    { ...REPOSO, enciende: 'nucleo/cache' },
    { ...REPOSO, enciende: 'nucleo/reordenar' },
    { ...REPOSO, enciende: 'sm/cache' },
    { ...REPOSO, enciende: 'sm/registros', espera: 5 },
    { enciende: 'sm/planificador', corre: 26, espera: 5 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.5): number =>
  enciende === pieza ? cuanta : 0;

const SUELO = 0.4;
const [CPU, GPU] = [-7.8, 7.8];

/** Muchas iguales en filas y columnas, con el centro donde se diga. */
const varias = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: V3,
  [columnas, filas]: readonly [number, number],
  [pasoX, pasoZ]: readonly [number, number],
  material: Material,
  mas: Mas = {},
): Solido => ({
  ...caja(
    id,
    pieza,
    [x - ((columnas - 1) * pasoX) / 2, y, z - ((filas - 1) * pasoZ) / 2],
    mide,
    material,
    mas,
  ),
  copias: { cuantas: [columnas, 1, filas], paso: [pasoX, 1, pasoZ] },
});

/** Losetas de 32 KB. */
const LOSETA = 0.86;
const memoria = (
  id: string,
  pieza: string,
  en: V3,
  cuantas: readonly [number, number],
  material: Material,
  mas: Mas,
): Solido =>
  varias(id, pieza, en, [LOSETA - 0.08, 0.3, LOSETA - 0.08], cuantas, [LOSETA, LOSETA], material, mas);

/** Bloques que hacen una multiplicación con suma en cada ciclo. */
const CUENTA = 0.74;
const cuentas = (id: string, pieza: string, en: V3, cuantas: readonly [number, number]): Solido =>
  varias(id, pieza, en, [0.56, 0.4, 0.56], cuantas, [CUENTA, CUENTA], 'cobre');

const letrero = (id: string, pieza: string, x: number, hilos: string, porCiclo: number): readonly Solido[] =>
  cartela(id, pieza, [x, 0, 8.8], {
    renglones: [hilos, `${String(porCiclo)} cuentas por ciclo`],
    cuerpo: 0.95,
    ancho: 14.2,
  });

function nucleo(estado: Estado): readonly Solido[] {
  const [adivinar, reordenar, cache] = ['nucleo/adivinar', 'nucleo/reordenar', 'nucleo/cache'];
  const guarda = { luz: luzDe(estado, cache, 0.25) };
  const busca = estado.enciende === reordenar;
  /** La ventana, casilla a casilla: 32 por fila y diez filas. */
  const [X, Z] = [CPU, 1.1];
  const casilla = (columna: number, fila: number, y: number): V3 => [
    X + (columna - 15.5) * 0.41,
    y,
    Z + (fila - 4.5) * 0.36,
  ];
  return [
    caja('nucleo', 'nucleo', [CPU, 0, 0], [14.2, SUELO, 12.6], 'ceramica'),
    // Un camino que se parte en dos, y la bola ya va por uno sin saber si es ese.
    caja('adivinar/base', adivinar, [CPU + 4.7, SUELO, -4.2], [3.9, 0.2, 3.4], 'aluminio'),
    ...[-0.9, 0.9].map((x, i) =>
      caja(
        `adivinar/via/${String(i)}`,
        adivinar,
        [CPU + 4.7 + x, SUELO + 0.2, -4.9],
        [0.5, 0.2, 1.7],
        'papel',
        {
          tono: i === 0 ? -0.35 : 0,
        },
      ),
    ),
    caja('adivinar/cruce', adivinar, [CPU + 4.7, SUELO + 0.2, -3.8], [2.3, 0.2, 0.5], 'papel'),
    caja('adivinar/entra', adivinar, [CPU + 4.7, SUELO + 0.2, -3.05], [0.5, 0.2, 1], 'papel'),
    {
      id: 'adivinar/bola',
      pieza: adivinar,
      forma: 'esfera',
      en: [CPU + 5.6, SUELO + 0.4, -4.9],
      mide: [0.55, 0.55, 0.55],
      material: 'oro',
    },
    // Treinta y tres losetas: una de L1 y treinta y dos de L2.
    memoria('cache/l2', cache, [CPU - 3, SUELO, -4], [8, 4], 'laca', guarda),
    memoria('cache/l1', cache, [CPU + 1.35, SUELO, -2.7], [1, 1], 'oro', guarda),
    ...flecha(
      'cache/esta',
      cache,
      [CPU - 1.7, SUELO + 0.35, -3.6],
      casilla(4, 1, SUELO + 0.3),
      { arco: 1.1, radio: 0.08, tendida: estado.enciende === cache },
      { luz: 1 },
    ),
    // La ventana. Cuando falta un dato, una casilla se queda levantada y otras de más adelante bajan a hacerse.
    caja('ventana', reordenar, [X, SUELO, Z], [13.5, 0.12, 3.8], 'resina'),
    varias(
      'ventana/casillas',
      reordenar,
      [X, SUELO + 0.12, Z],
      [0.34, 0.12, 0.28],
      [32, 10],
      [0.41, 0.36],
      'papel',
      {
        luz: luzDe(estado, reordenar, 0.06),
      },
    ),
    caja(
      'ventana/parada',
      reordenar,
      casilla(4, 1, SUELO + (busca ? 0.75 : 0.13)),
      [0.42, 0.24, 0.36],
      'papel',
      {
        luz: busca ? 1 : 0,
      },
    ),
    ...[
      [9, 1],
      [15, 2],
      [22, 4],
      [28, 5],
    ].flatMap(([columna = 0, fila = 0], i): readonly Solido[] => {
      const suya = casilla(columna, fila, SUELO + 0.16);
      const llega: V3 = [CPU + (i - 1.5) * 1.48, SUELO + 0.5, 3.9];
      return [
        caja(`ventana/lista/${String(i)}`, reordenar, suya, [0.36, 0.14, 0.3], 'oro', {
          luz: busca ? 0.7 : 0,
        }),
        ...flecha(
          `ventana/sale/${String(i)}`,
          reordenar,
          suya,
          llega,
          { arco: 0.9, radio: 0.06, tendida: busca },
          { luz: 1 },
        ),
      ];
    }),
    cuentas('nucleo/cuentas', 'nucleo/cuentas', [CPU, SUELO, 4.7], [8, 2]),
    ...letrero('nucleo/dice', 'nucleo', CPU, 'un núcleo, 2 hilos', 16),
  ];
}

/** Los cuarenta y ocho grupos de treinta y dos hilos, de pie en los registros. */
const GRUPOS = [16, 3] as const;
const sitioDe = (grupo: number, alto: number): V3 => [
  GPU + ((grupo % GRUPOS[0]) - (GRUPOS[0] - 1) / 2) * 0.82,
  alto,
  -1.2 + (Math.floor(grupo / GRUPOS[0]) - 1) * 0.72,
];

function sm(estado: Estado): readonly Solido[] {
  const { corre, espera } = estado;
  const [planificador, registros, cache] = ['sm/planificador', 'sm/registros', 'sm/cache'];
  const elige = estado.enciende === planificador;
  const SIENTA = SUELO + 0.3;
  return [
    caja('sm', 'sm', [GPU, 0, 0], [14.2, SUELO, 12.6], 'ceramica', { tono: -0.12 }),
    // Cuatro planificadores, y del primero sale el dedo que señala a quién le toca.
    varias('planificador', planificador, [GPU - 4, SUELO, -4.5], [1.1, 0.7, 1.4], [4, 1], [1.4, 1], 'oro', {
      luz: luzDe(estado, planificador, 0.4),
    }),
    ...flecha(
      'planificador/elige',
      planificador,
      [GPU - 4 - 1.5 * 1.4, SUELO + 0.75, -4.2],
      sitioDe(corre, SIENTA + 0.95),
      { arco: 1.1, radio: 0.09 },
      { luz: elige ? 1 : 0 },
    ),
    // Cuatro losetas para todos.
    memoria('sm/l1', cache, [GPU + 4.9, SUELO, -4.6], [2, 2], 'laca', { luz: luzDe(estado, cache, 0.25) }),
    ...flecha(
      'sm/falta',
      cache,
      sitioDe(corre, SIENTA + 0.9),
      [GPU + 4.6, SUELO + 0.45, -4.3],
      { arco: 1.6, radio: 0.08, tendida: estado.enciende === cache },
      { luz: 1 },
    ),
    // Los registros son ocho losetas, y en ellos están de pie todos los hilos que caben.
    memoria('registros/losetas', registros, [GPU + 1.2, SUELO, -4.6], [4, 2], 'aluminio', {
      luz: luzDe(estado, registros, 0.25),
    }),
    caja('registros/suelo', registros, [GPU, SUELO, -1.2], [13.4, 0.28, 2.3], 'aluminio', {
      luz: luzDe(estado, registros, 0.1),
    }),
    ...Array.from({ length: GRUPOS[0] * GRUPOS[1] }, (_, grupo) => {
      const parado = grupo === espera;
      return caja(
        `grupo/${String(grupo)}`,
        registros,
        sitioDe(grupo, SIENTA - 0.02),
        [0.62, parado ? 0.3 : grupo === corre ? 1.05 : 0.7, 0.2],
        'papel',
        { luz: parado || grupo === corre ? 0.9 : 0, turno: 0.2 },
      );
    }),
    cuentas('sm/cuentas', 'sm/cuentas', [GPU, SUELO, 3.1], [16, 8]),
    ...letrero('sm/dice', 'sm', GPU, 'un SM, 1536 hilos', 128),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...nucleo(estado), ...sm(estado)], { grados: -7, altura: 47 });
