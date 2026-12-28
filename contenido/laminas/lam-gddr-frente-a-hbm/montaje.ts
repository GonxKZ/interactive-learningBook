/**
 * Dos placas del mismo tamaño. En la de la izquierda, la memoria son doce chips alrededor del procesador, y a cada uno
 * llegan dos pistas gordas por las que los bits van pegados. En la de la derecha son cuatro pilas encima de una lámina de
 * silicio, y de cada una salen sesenta y cuatro rayas finas con algún bit suelto. En los dos lados, una raya son dieciséis cables.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Dónde está el dato que se sigue. */
  readonly dato: keyof typeof SITIOS | null;
}

/** El centro de cada placa, a lo ancho. */
const [PLACA, PAQUETE] = [-8.1, 8.1];
const SUELO = 0.4;
/** La lámina de silicio, encima de la base del paquete. */
const LAMINA = 0.25;
const ENCIMA = SUELO + LAMINA;

/** Una pila: lo que mide de lado, lo que hay de un piso al siguiente y cuántos pisos. */
const [LADO, PISO, PISOS] = [2.8, 0.45, 4];
/** La de delante, a la izquierda, tiene los pisos separados, para que se vea lo que los atraviesa. */
const ABIERTA: readonly [number, number] = [-4.6, 1.9];
const PISO_ABIERTA = 0.75;

const SITIOS = {
  'placa/chips': [PLACA - 6.2, SUELO + 0.6, 2.3],
  'placa/cables': [PLACA - 4.2, SUELO + 0.35, 2.3],
  'placa/gpu': [PLACA - 1.7, SUELO + 1, 1.6],
  'paquete/pila': [PAQUETE + ABIERTA[0], ENCIMA + PISO_ABIERTA * 2 + 0.2, ABIERTA[1] + 1.1],
  'paquete/pila/agujeros': [PAQUETE + ABIERTA[0], ENCIMA + PISO_ABIERTA + 0.2, ABIERTA[1] + 1.1],
  'paquete/lamina': [PAQUETE - 2.65, ENCIMA + 0.1, ABIERTA[1] + 0.6],
  'paquete/gpu': [PAQUETE - 1.2, ENCIMA + 0.6, ABIERTA[1] + 0.6],
} as const satisfies Readonly<Record<string, V3>>;

export const REPOSO: Estado = { dato: null };

export const estadoDelPaso = pasosDe<Estado>({
  gddr: [{ dato: 'placa/chips' }, { dato: 'placa/cables' }, { dato: 'placa/gpu' }],
  hbm: [
    { dato: 'paquete/pila' },
    { dato: 'paquete/pila/agujeros' },
    { dato: 'paquete/lamina' },
    { dato: 'paquete/gpu' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que se usa en el paso, encendido a medias: lo que más brilla es el dato que va por ahí. */
const luzDe = ({ dato }: Estado, pieza: string, cuanta = 0.35): number => (dato === pieza ? cuanta : 0);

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

/** Los cuatro lados de la GPU: hacia dónde queda cada uno. */
const LADOS = [
  { cual: 'izquierda', x: -1, z: 0 },
  { cual: 'derecha', x: 1, z: 0 },
  { cual: 'fondo', x: 0, z: -1 },
  { cual: 'delante', x: 0, z: 1 },
] as const;

function placa(estado: Estado): readonly Solido[] {
  const [gpu, chips, cables] = ['placa/gpu', 'placa/chips', 'placa/cables'];
  const mas = { luz: luzDe(estado, cables) };
  return [
    caja('placa', 'placa', [PLACA, 0, 0], [15, SUELO, 13.6], 'laca'),
    caja('placa/base', gpu, [PLACA, SUELO, 0], [6.6, 0.3, 6.6], 'ceramica', { luz: luzDe(estado, gpu, 0.3) }),
    caja('placa/gpu', gpu, [PLACA, SUELO + 0.3, 0], [4.6, 0.6, 4.6], 'silicio', {
      impresos: [letra('GPU', 1.5, [0, 0], { tinta: 'claro' })],
      luz: luzDe(estado, gpu),
    }),
    // Tres chips en cada lado, con dos pistas cada uno. En ellas, los bits van uno detrás de otro.
    ...LADOS.flatMap(({ cual, x, z }): readonly Solido[] => {
      const tumbado = z !== 0;
      const [aX, aZ] = [PLACA + x * 6.35, z * 5.75];
      const [medioX, medioZ] = [PLACA + x * 4.35, z * 4.2];
      const largo = tumbado ? 1.8 : 2.1;
      return [
        varias(
          `chips/${cual}`,
          chips,
          [aX, SUELO, aZ],
          tumbado ? [1.9, 0.55, 1.4] : [1.9, 0.55, 1.9],
          tumbado ? [3, 1] : [1, 3],
          [2.3, 2.3],
          'resina',
          { luz: luzDe(estado, chips, 0.08) },
        ),
        ...[-0.4, 0.4].flatMap((corre, i): readonly Solido[] => {
          const donde: V3 = [medioX + (tumbado ? corre : 0), SUELO, medioZ + (tumbado ? 0 : corre)];
          return [
            varias(
              `pistas/${cual}/${String(i)}`,
              cables,
              donde,
              tumbado ? [0.34, 0.1, largo] : [largo, 0.1, 0.34],
              tumbado ? [3, 1] : [1, 3],
              [2.3, 2.3],
              'cobre',
              mas,
            ),
            ...[-1, 0, 1].map((chip) =>
              varias(
                `bits/${cual}/${String(i)}/${String(chip)}`,
                cables,
                [donde[0] + (tumbado ? chip * 2.3 : 0), SUELO + 0.1, donde[2] + (tumbado ? 0 : chip * 2.3)],
                [0.16, 0.16, 0.16],
                tumbado ? [1, 7] : [8, 1],
                [0.26, 0.26],
                'papel',
                mas,
              ),
            ),
          ];
        }),
      ];
    }),
    ...cartela('placa/nombre', 'placa', [PLACA - 4.4, 0, 7.9], {
      renglones: ['GDDR'],
      cuerpo: 1.3,
      ancho: 5.4,
    }),
    ...cartela(
      'placa/dice',
      cables,
      [PLACA + 2.9, 0, 7.9],
      { renglones: ['384 × 21 Gbit/s'], cuerpo: 0.95, ancho: 9, fondo: 2.4 },
      { luz: luzDe(estado, cables, 0.8) },
    ),
  ];
}

/** Las cuatro pilas. Cada piso es un chip, y unos conductores los atraviesan todos hasta la lámina. */
function pilas(estado: Estado): readonly Solido[] {
  const [pila, agujeros] = ['paquete/pila', 'paquete/pila/agujeros'];
  return [-4.6, 4.6].flatMap((x) =>
    [-1.9, 1.9].flatMap((z): readonly Solido[] => {
      const suya = `${String(x)}/${String(z)}`;
      const piso = x === ABIERTA[0] && z === ABIERTA[1] ? PISO_ABIERTA : PISO;
      return [
        {
          ...caja(`pila/${suya}`, pila, [PAQUETE + x, ENCIMA + piso - 0.2, z], [LADO, 0.2, LADO], 'resina', {
            luz: luzDe(estado, pila, 0.08),
          }),
          copias: { cuantas: [1, PISOS, 1], paso: [1, piso, 1] },
        },
        varias(
          `agujeros/${suya}`,
          agujeros,
          [PAQUETE + x, ENCIMA, z],
          [0.14, piso * PISOS + 0.06, 0.14],
          [6, 6],
          [0.46, 0.46],
          'cobre',
          { luz: luzDe(estado, agujeros, 0.9) },
        ),
      ];
    }),
  );
}

function paquete(estado: Estado): readonly Solido[] {
  const [gpu, lamina] = ['paquete/gpu', 'paquete/lamina'];
  // La lámina y sus rayas ocupan mucho más que el dato que las cruza. Con poca luz, y el cobre oscurecido, que lo refleja
  // todo, el que más brilla sigue siendo él.
  const mas = { luz: luzDe(estado, lamina, 0.1) };
  const rayas = { luz: 0, tono: estado.dato === lamina ? -0.6 : 0 };
  return [
    caja('paquete', 'paquete', [PAQUETE, 0, 0], [15, SUELO, 13.6], 'laca', { tono: -0.3 }),
    caja('paquete/lamina', lamina, [PAQUETE, SUELO, 0], [13.4, LAMINA, 8.4], 'silicio', mas),
    caja('paquete/gpu', gpu, [PAQUETE, ENCIMA, 0], [4, 0.6, 6.8], 'silicio', {
      impresos: [letra('GPU', 1.5, [0, 0], { tinta: 'claro' })],
      tono: -0.2,
      luz: luzDe(estado, gpu),
    }),
    ...pilas(estado),
    // Las rayas, sesenta y cuatro por pila, y entre todas unos pocos bits.
    ...[-1, 1].flatMap((lado) =>
      [-1.9, 1.9].flatMap((z): readonly Solido[] => [
        varias(
          `rayas/${String(lado)}/${String(z)}`,
          lamina,
          [PAQUETE + lado * 2.6, ENCIMA, z],
          [1.2, 0.04, 0.022],
          [1, 64],
          [1, 0.043],
          'cobre',
          rayas,
        ),
        ...[-0.4, 0, 0.4].map((corre, i) =>
          varias(
            `sueltos/${String(lado)}/${String(z)}/${String(i)}`,
            lamina,
            [PAQUETE + lado * 2.6 + corre, ENCIMA + 0.04, z + (i - 1) * 0.1],
            [0.09, 0.09, 0.09],
            [1, 8],
            [1, 0.33],
            'papel',
            mas,
          ),
        ),
      ]),
    ),
    ...cartela('paquete/nombre', 'paquete', [PAQUETE - 4.4, 0, 7.9], {
      renglones: ['HBM'],
      cuerpo: 1.3,
      ancho: 5.4,
    }),
    ...cartela(
      'paquete/dice',
      lamina,
      [PAQUETE + 2.9, 0, 7.9],
      { renglones: ['4096 × 1,8 Gbit/s'], cuerpo: 0.95, ancho: 9, fondo: 2.4 },
      { luz: luzDe(estado, lamina, 0.8) },
    ),
  ];
}

/** El dato que se sigue en los recorridos. */
const seguido = ({ dato }: Estado): readonly Solido[] =>
  dato === null ? [] : [caja('dato', dato, SITIOS[dato], [0.8, 0.5, 0.8], 'papel', { luz: 1, turno: 0.3 })];

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...placa(estado),
      ...paquete(estado),
      // Vale para los dos lados, y por eso va entre ellos: contando rayas salen los cables de los letreros.
      ...cartela('dice-las-rayas', null, [0, 0, 10.7], {
        renglones: ['una raya, 16 cables'],
        cuerpo: 0.95,
      }),
      ...seguido(estado),
    ],
    { grados: -7, altura: 47 },
  );
