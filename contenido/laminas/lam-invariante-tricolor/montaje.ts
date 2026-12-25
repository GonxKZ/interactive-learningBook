/**
 * El color de un objeto es también su altura: el blanco está casi en el suelo, el gris, a medias y el negro, arriba del
 * todo. El recolector es un puente que va de `b` a `a`, y detrás tiene su bandeja de pendientes, que es lo que hay en gris.
 * Delante, el programa, que cambia las flechas. Cada barrera es un cubo de pintura gris con un tubo que llega hasta `c`.
 *
 * El caso es el que se pierde en `ejemplos/recoleccion-concurrente/ordenes`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Color = 'blanco' | 'gris' | 'negro';
type Objeto = 'a' | 'b' | 'c';
type Barrera = 'de-insercion' | 'de-borrado';

export interface Estado {
  readonly color: Readonly<Record<Objeto, Color>>;
  /** `c` se ha liberado. */
  readonly sinC: boolean;
  readonly deA: boolean;
  readonly deB: boolean;
  /** A quién mira el recolector y en quién escribe el programa. */
  readonly recolector: 'a' | 'b' | 'fin';
  readonly programa: 'a' | 'b' | 'nada';
  readonly barrera?: Barrera;
  readonly mira?: Objeto | 'pone' | 'quita' | Barrera;
}

/** El programa ha colgado `c` de `b` y todavía no lo ha quitado de `a`. */
export const REPOSO: Estado = {
  color: { a: 'gris', b: 'negro', c: 'blanco' },
  sinC: false,
  deA: true,
  deB: true,
  recolector: 'b',
  programa: 'b',
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'como-se-pierde': [
    { ...REPOSO, deB: false, programa: 'nada', mira: 'b' },
    { ...REPOSO, mira: 'pone' },
    { ...REPOSO, deA: false, programa: 'a', mira: 'quita' },
    {
      ...REPOSO,
      color: { a: 'negro', b: 'negro', c: 'blanco' },
      deA: false,
      programa: 'nada',
      recolector: 'a',
      mira: 'a',
    },
    {
      ...REPOSO,
      color: { a: 'negro', b: 'negro', c: 'blanco' },
      sinC: true,
      deA: false,
      programa: 'nada',
      recolector: 'fin',
      mira: 'c',
    },
  ],
  'como-se-evita': [
    {
      ...REPOSO,
      color: { a: 'gris', b: 'negro', c: 'gris' },
      barrera: 'de-insercion',
      mira: 'de-insercion',
    },
    {
      ...REPOSO,
      color: { a: 'gris', b: 'negro', c: 'gris' },
      deA: false,
      programa: 'a',
      barrera: 'de-borrado',
      mira: 'de-borrado',
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que hay que oscurecer el óxido para que no se confunda con el papel. */
const GRIS = -0.7;
const DE_COLOR = {
  blanco: { alto: 0.4, material: 'papel', tono: 0, tinta: 'tinta' },
  gris: { alto: 0.95, material: 'oxido', tono: GRIS, tinta: 'tinta' },
  negro: { alto: 1.5, material: 'resina', tono: 0, tinta: 'claro' },
} as const;

const OBJETOS = {
  a: { pieza: 'gris', x: -9.8, casilla: 1 },
  b: { pieza: 'negro', x: 9.8, casilla: -1 },
  c: { pieza: 'blanco', x: 0, casilla: 0 },
} as const;
const NOMBRES: readonly Objeto[] = ['a', 'b', 'c'];
const Z = { avisos: -6.6, recolector: -2, objetos: 1, programa: 5.1 } as const;
/** Lo que mide el puente del recolector, que pasa por encima del más alto. */
const PUENTE = { ancho: 8.6, alto: 1.8, fondo: 1.7 } as const;
const MIDE = { ancho: 7, fondo: 4.4, c: 5.4 } as const;
/** Los objetos y las flechas que los unen se levantan a la vez. */
const SUBE: Mas = { aparte: [0, 0.6, 0], turno: 0.4 };

const altoDe = (cual: Objeto, { color, sinC }: Estado): number =>
  cual === 'c' && sinC ? 0.05 : DE_COLOR[color[cual]].alto;

/**
 * Un objeto con su nombre y, si puede apuntar a otro, la casilla de donde sale la flecha. Cuando el recolector lo mira se
 * enciende la casilla, que está vacía, y el objeto se queda de su color.
 */
function objeto(cual: Objeto, estado: Estado): readonly Solido[] {
  const { color, sinC, mira } = estado;
  const { pieza, x, casilla } = OBJETOS[cual];
  const { material, tono, tinta } = DE_COLOR[color[cual]];
  const alto = altoDe(cual, estado);
  const libre = cual === 'c' && sinC;
  const luz = mira === cual ? 1 : 0;
  const ancho = casilla === 0 ? MIDE.c : MIDE.ancho;
  return [
    caja(cual, pieza, [x, SUELO, Z.objetos], [ancho, alto, MIDE.fondo], libre ? 'carton' : material, {
      tono: libre ? -0.35 : tono,
      impresos: [letra(cual, 2.6, [casilla * -1.5, 0], { tinta })],
      luz: casilla === 0 ? luz : 0,
      ...SUBE,
    }),
    ...(casilla === 0
      ? []
      : [
          caja(
            `${cual}-casilla`,
            pieza,
            [x + casilla * 1.75, SUELO + alto, Z.objetos],
            [2.7, 0.2, 2.7],
            'papel',
            { luz, ...SUBE },
          ),
        ]),
  ];
}

function lasFlechas(estado: Estado): readonly Solido[] {
  const { deA, deB, mira } = estado;
  const llega = SUELO + altoDe('c', estado) + 0.1;
  const sale = (cual: 'a' | 'b'): V3 => [
    OBJETOS[cual].x + OBJETOS[cual].casilla * 1.75,
    SUELO + altoDe(cual, estado) + 0.2,
    Z.objetos,
  ];
  return [
    ...flecha(
      'la-que-se-quita',
      'la-que-se-quita',
      sale('a'),
      [-MIDE.c / 2 + 0.5, llega, Z.objetos + 0.6],
      { tendida: deA, arco: 1.6, radio: 0.2 },
      { luz: mira === 'quita' ? 1 : 0.2, ...SUBE },
    ),
    ...flecha(
      'la-que-se-pone',
      'la-que-se-pone',
      sale('b'),
      [MIDE.c / 2 - 0.5, llega, Z.objetos + 0.6],
      { tendida: deB, arco: 1.6, radio: 0.2, material: 'oxido' },
      { luz: mira === 'pone' || mira === 'c' ? 1 : 0.2, ...SUBE },
    ),
  ];
}

/** El recolector está encima del que mira, y el programa, delante del que cambia. */
function losDos({ recolector, programa, mira }: Estado): readonly Solido[] {
  const x = recolector === 'fin' ? 0 : OBJETOS[recolector].x;
  const luz = mira === 'a' || mira === 'b' ? 0.6 : 0;
  const pata = (lado: -1 | 1): Solido =>
    caja(
      `recolector-pata-${lado === 1 ? 'derecha' : 'izquierda'}`,
      'monton',
      [x + lado * (PUENTE.ancho / 2 - 0.25), SUELO, Z.recolector],
      [0.5, PUENTE.alto, 1],
      'cobre',
      { luz },
    );
  return [
    pata(-1),
    pata(1),
    caja(
      'recolector',
      'monton',
      [x, SUELO + PUENTE.alto, Z.recolector],
      [PUENTE.ancho, 0.4, PUENTE.fondo],
      'cobre',
      { impresos: [letra('recolector', 1.08, [0, 0], { letra: 'interfaz' })], luz },
    ),
    caja(
      'programa',
      'flechas',
      [programa === 'nada' ? 0 : OBJETOS[programa].x, SUELO, Z.programa],
      [7, 0.5, 1.9],
      'resina',
      {
        impresos: [letra('programa', 1.05, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
        luz: mira === 'pone' || mira === 'quita' ? 0.6 : 0,
      },
    ),
  ];
}

/** La bandeja de pendientes: una ficha por cada objeto en gris. */
function pendientes({ color, barrera }: Estado): readonly Solido[] {
  const ficha = (cual: 'a' | 'c', x: number): Solido => {
    const esta = color[cual] === 'gris';
    return caja(
      `pendiente-${cual}`,
      cual === 'a' ? 'gris' : (barrera ?? 'avisos'),
      [x, SUELO, Z.avisos],
      [1.7, esta ? 0.6 : 0.05, 1.8],
      esta ? 'oxido' : 'carton',
      { tono: esta ? GRIS : -0.35, impresos: esta ? [letra(cual, 1.4)] : [] },
    );
  };
  return [
    caja('pendientes-rotulo', 'monton', [-1.85, SUELO, Z.avisos], [6.1, 0.12, 1.8], 'papel', {
      impresos: [letra('pendientes', 0.95, [0, 0], { letra: 'interfaz' })],
    }),
    ficha('a', 2.2),
    ficha('c', 4.1),
  ];
}

const BARRERAS = [
  { id: 'de-borrado', dice: 'borrado', x: -11.4, ancho: 5.4, cubo: -7.5 },
  { id: 'de-insercion', dice: 'inserción', x: 11.9, ancho: 6.4, cubo: 7.5 },
] as const;

/** Un cubo de pintura y el tubo por el que llega a `c`. Solo pinta el que está vigilando. */
function avisos(estado: Estado): readonly Solido[] {
  const { barrera, mira } = estado;
  return BARRERAS.flatMap(({ id, dice, x, ancho, cubo }): readonly Solido[] => {
    const pinta = barrera === id;
    const hacia = Math.sign(cubo);
    return [
      caja(`${id}-rotulo`, id, [x, SUELO, Z.avisos], [ancho, 0.5, 1.9], 'resina', {
        impresos: [letra(dice, 0.98, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
        luz: mira === id ? 0.8 : 0,
        aparte: [0, 1, 0],
        turno: 0.6,
      }),
      {
        id: `${id}-cubo`,
        pieza: id,
        forma: 'vaso',
        en: [cubo, SUELO, Z.avisos],
        mide: [1.9, 1.5, 1.9],
        pared: 0.2,
        material: 'aluminio',
      },
      {
        id: `${id}-pintura`,
        pieza: id,
        forma: 'cilindro',
        en: [cubo, SUELO + 0.2, Z.avisos],
        mide: [1.5, pinta ? 0.5 : 1, 1.5],
        material: 'oxido',
        tono: GRIS,
      },
      ...flecha(
        `${id}-tubo`,
        id,
        [cubo - hacia * 0.8, SUELO + 0.5, Z.avisos + 0.3],
        [hacia * 2.1, SUELO + altoDe('c', estado) + 0.1, Z.objetos - 1.7],
        { tendida: pinta, arco: 0.4, radio: 0.24, material: 'aluminio' },
        { luz: 0 },
      ),
      // La pintura sale del cubo y escurre alrededor de `c`.
      caja(
        `${id}-charco`,
        id,
        pinta ? [0, SUELO, Z.objetos] : [cubo, SUELO + 0.25, Z.avisos],
        pinta ? [MIDE.c + 0.7, 0.08, MIDE.fondo + 0.7] : [0.8, 0.3, 0.8],
        'oxido',
        { tono: GRIS },
      ),
    ];
  });
}

const suelo = (
  id: string,
  pieza: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  tono: number,
): Solido =>
  caja(id, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, SUELO, z1 - z0], 'carton', { tono });

const todo = (estado: Estado): readonly Solido[] => [
  suelo('suelo-avisos', 'avisos', [-15.6, 15.6], [-8, -5], -0.15),
  suelo('suelo-monton', 'monton', [-15.6, 15.6], [-4.8, 3.7], 0),
  suelo('suelo-programa', 'flechas', [-15.6, 15.6], [3.9, 6.4], -0.15),
  ...NOMBRES.flatMap((cual) => objeto(cual, estado)),
  ...lasFlechas(estado),
  ...losDos(estado),
  ...pendientes(estado),
  ...avisos(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
