/**
 * El color de un objeto es también su altura: el blanco está casi en el suelo, el gris, a medias y el negro, arriba del
 * todo. El recolector es un puente que se pone encima del que mira, y detrás tiene su bandeja de pendientes, que es lo que
 * hay en gris. Delante, el programa, que cambia las flechas y lleva una variable en la mano. Cada barrera es un cubo de
 * pintura gris con un tubo que llega hasta el que pinta.
 *
 * Los órdenes son los que salen al ejecutar `ejemplos/recoleccion-concurrente/ordenes` y su ejercicio.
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
  /** Quién apunta a `c`: el objeto de siempre, el nuevo y la variable del programa. */
  readonly deA: boolean;
  readonly deB: boolean;
  readonly deVariable: boolean;
  /** Uno que ha nacido con la búsqueda empezada. Mientras vive, la variable lleva a él. Sin sitio, ya se ha liberado. */
  readonly nuevo?: { readonly color: 'blanco' | 'negro'; readonly sinSitio?: true };
  /** A quién mira el recolector. Agachado, está sin empezar o a punto de coger al siguiente. */
  readonly recolector: Objeto | 'agachado';
  /** En quién escribe el programa. */
  readonly programa: 'a' | 'b' | 'nada';
  /** El programa espera mientras se repasan sus variables. */
  readonly parado: boolean;
  /** La barrera que avisa en este paso y a quién pinta de gris. */
  readonly barrera?: { readonly cual: Barrera; readonly pinta: 'b' | 'c' };
  /** La pieza que se enciende. */
  readonly mira?: string;
}

/** El programa ha colgado `c` de `b` y todavía no lo ha quitado de `a`. */
export const REPOSO: Estado = {
  color: { a: 'gris', b: 'negro', c: 'blanco' },
  sinC: false,
  deA: true,
  deB: true,
  deVariable: false,
  recolector: 'b',
  programa: 'b',
  parado: false,
};

const colores = (a: Color, b: Color, c: Color): Estado['color'] => ({ a, b, c });
/** Antes de que el programa toque nada, con `b` ya mirado. */
const SIN_TOCAR: Estado = { ...REPOSO, deB: false, programa: 'nada' };
const DE_INSERCION = { cual: 'de-insercion', pinta: 'c' } as const;
const DE_BORRADO = { cual: 'de-borrado', pinta: 'c' } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'con-el-programa-quieto': [
    { ...SIN_TOCAR, color: colores('gris', 'gris', 'blanco'), recolector: 'agachado', mira: 'pendientes' },
    { ...SIN_TOCAR, color: colores('negro', 'gris', 'gris'), recolector: 'a', mira: 'gris' },
    { ...SIN_TOCAR, color: colores('negro', 'negro', 'gris'), recolector: 'b', mira: 'negro' },
    { ...SIN_TOCAR, color: colores('negro', 'negro', 'negro'), recolector: 'c', mira: 'blanco' },
  ],
  'como-se-pierde': [
    { ...SIN_TOCAR, mira: 'negro' },
    { ...REPOSO, mira: 'la-que-se-pone' },
    { ...REPOSO, deA: false, programa: 'a', mira: 'la-que-se-quita' },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'blanco'),
      deA: false,
      programa: 'nada',
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'blanco'),
      sinC: true,
      deA: false,
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'si-empieza-por-a': [
    { ...SIN_TOCAR, color: colores('negro', 'gris', 'gris'), recolector: 'a', mira: 'gris' },
    { ...REPOSO, color: colores('negro', 'gris', 'gris'), recolector: 'a', mira: 'la-que-se-pone' },
    {
      ...REPOSO,
      color: colores('negro', 'gris', 'gris'),
      deA: false,
      recolector: 'a',
      programa: 'a',
      mira: 'la-que-se-quita',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      deA: false,
      programa: 'nada',
      recolector: 'b',
      mira: 'negro',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      deA: false,
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'solo-se-pone': [
    { ...REPOSO, mira: 'la-que-se-pone' },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      programa: 'nada',
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'solo-se-quita': [
    { ...SIN_TOCAR, deA: false, programa: 'a', mira: 'la-que-se-quita' },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'blanco'),
      deA: false,
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'blanco'),
      sinC: true,
      deA: false,
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'avisa-la-de-insercion': [
    {
      ...REPOSO,
      color: colores('gris', 'negro', 'gris'),
      barrera: DE_INSERCION,
      mira: 'de-insercion',
    },
    {
      ...REPOSO,
      color: colores('gris', 'negro', 'gris'),
      deA: false,
      programa: 'a',
      mira: 'la-que-se-quita',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      deA: false,
      programa: 'nada',
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      deA: false,
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'avisa-la-de-borrado': [
    { ...REPOSO, mira: 'la-que-se-pone' },
    {
      ...REPOSO,
      color: colores('gris', 'negro', 'gris'),
      deA: false,
      programa: 'a',
      barrera: DE_BORRADO,
      mira: 'de-borrado',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      deA: false,
      programa: 'nada',
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      deA: false,
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'basura-hasta-el-siguiente': [
    {
      ...SIN_TOCAR,
      color: colores('gris', 'negro', 'gris'),
      deA: false,
      programa: 'a',
      barrera: DE_BORRADO,
      mira: 'de-borrado',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'negro'),
      deA: false,
      recolector: 'c',
      mira: 'blanco',
    },
    {
      ...SIN_TOCAR,
      color: colores('gris', 'gris', 'blanco'),
      deA: false,
      recolector: 'agachado',
      mira: 'pendientes',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'blanco'),
      sinC: true,
      deA: false,
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'por-una-variable': [
    { ...SIN_TOCAR, deVariable: true, programa: 'a', mira: 'variable' },
    { ...SIN_TOCAR, deVariable: true, deA: false, programa: 'a', mira: 'la-que-se-quita' },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'blanco'),
      deVariable: true,
      deA: false,
      programa: 'a',
      recolector: 'a',
      mira: 'pendientes',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'gris'),
      deVariable: true,
      deA: false,
      programa: 'a',
      parado: true,
      recolector: 'a',
      mira: 'variable',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'negro'),
      deVariable: true,
      deA: false,
      programa: 'a',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'se-cuela': [
    { ...REPOSO, mira: 'la-que-se-pone' },
    { ...REPOSO, color: colores('negro', 'negro', 'gris'), recolector: 'a', mira: 'gris' },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      barrera: DE_INSERCION,
      recolector: 'a',
      mira: 'de-insercion',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'nace-en-negro': [
    { ...SIN_TOCAR, nuevo: { color: 'negro' }, deVariable: true, mira: 'programa' },
    { ...SIN_TOCAR, nuevo: { color: 'negro' }, mira: 'variable' },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'negro'),
      nuevo: { color: 'negro' },
      recolector: 'c',
      mira: 'blanco',
    },
  ],
  'nace-en-blanco': [
    { ...SIN_TOCAR, nuevo: { color: 'blanco' }, deVariable: true, mira: 'programa' },
    { ...SIN_TOCAR, nuevo: { color: 'blanco' }, mira: 'variable' },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'negro'),
      nuevo: { color: 'blanco' },
      recolector: 'c',
      mira: 'blanco',
    },
    {
      ...SIN_TOCAR,
      color: colores('negro', 'negro', 'negro'),
      nuevo: { color: 'blanco', sinSitio: true },
      recolector: 'c',
      mira: 'programa',
    },
  ],
  'vuelve-a-gris': [
    {
      ...REPOSO,
      color: colores('gris', 'gris', 'blanco'),
      barrera: { cual: 'de-insercion', pinta: 'b' },
      recolector: 'agachado',
      mira: 'de-insercion',
    },
    {
      ...REPOSO,
      color: colores('gris', 'gris', 'blanco'),
      deA: false,
      programa: 'a',
      recolector: 'agachado',
      mira: 'la-que-se-quita',
    },
    {
      ...REPOSO,
      color: colores('negro', 'gris', 'blanco'),
      deA: false,
      programa: 'nada',
      recolector: 'a',
      mira: 'gris',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'gris'),
      deA: false,
      programa: 'nada',
      recolector: 'b',
      mira: 'negro',
    },
    {
      ...REPOSO,
      color: colores('negro', 'negro', 'negro'),
      deA: false,
      programa: 'nada',
      recolector: 'c',
      mira: 'blanco',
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
  negro: { alto: 1.5, material: 'resina', tono: -0.4, tinta: 'claro' },
} as const;

const OBJETOS = {
  a: { pieza: 'gris', x: -9.8, casilla: 1 },
  b: { pieza: 'negro', x: 9.8, casilla: -1 },
  c: { pieza: 'blanco', x: 0, casilla: 0 },
} as const;
const NOMBRES: readonly Objeto[] = ['a', 'b', 'c'];
const Z = { avisos: -6.6, recolector: -2, objetos: 1, programa: 5.15 } as const;
/** Lo que mide el puente del recolector, que pasa por encima del más alto. */
const PUENTE = { ancho: 8.6, alto: 1.8, fondo: 1.7 } as const;
const MIDE = { ancho: 7, fondo: 4.4, c: 5.4 } as const;
/** Los objetos y las flechas que los unen se levantan a la vez. */
const SUBE: Mas = { aparte: [0, 0.6, 0], turno: 0.4 };

const altoDe = (cual: Objeto, { color, sinC }: Estado): number =>
  cual === 'c' && sinC ? 0.05 : DE_COLOR[color[cual]].alto;
const luzDe = (pieza: string, { mira }: Estado, cuanta = 1): number => (mira === pieza ? cuanta : 0);

/**
 * Un objeto con su nombre y, si puede apuntar a otro, la casilla de donde sale la flecha. Cuando el recolector lo mira se
 * enciende la casilla, y el objeto se queda de su color. `c` solo se enciende al liberarse.
 */
function objeto(cual: Objeto, estado: Estado): readonly Solido[] {
  const { pieza, x, casilla } = OBJETOS[cual];
  const { material, tono, tinta } = DE_COLOR[estado.color[cual]];
  const alto = altoDe(cual, estado);
  const libre = cual === 'c' && estado.sinC;
  const ancho = casilla === 0 ? MIDE.c : MIDE.ancho;
  return [
    caja(cual, pieza, [x, SUELO, Z.objetos], [ancho, alto, MIDE.fondo], libre ? 'carton' : material, {
      tono: libre ? -0.35 : tono,
      impresos: [letra(cual, 2.6, [casilla * -1.5, 0], { tinta })],
      luz: libre ? luzDe(pieza, estado) : 0,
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
            { luz: luzDe(pieza, estado), ...SUBE },
          ),
        ]),
  ];
}

/** Entre `c` y `b`, y más adelante. Mientras no nace, está metido dentro de la mesa. */
const NUEVO = { x: 4.6, z: 2.35, ancho: 3.1, fondo: 2.3 } as const;
const altoDelNuevo = ({ nuevo }: Estado): number =>
  nuevo === undefined || nuevo.sinSitio === true ? 0.05 : DE_COLOR[nuevo.color].alto;
function elNuevo(estado: Estado): Solido {
  const { nuevo } = estado;
  const { material, tono, tinta } = DE_COLOR[nuevo?.color ?? 'blanco'];
  const libre = nuevo?.sinSitio === true;
  return caja(
    'd',
    'programa',
    [NUEVO.x, nuevo === undefined ? 0.1 : SUELO, NUEVO.z],
    [NUEVO.ancho, altoDelNuevo(estado), NUEVO.fondo],
    libre ? 'carton' : material,
    {
      tono: libre ? -0.35 : tono,
      impresos: nuevo === undefined ? [] : [letra('d', 1.9, [-0.7, 0], { tinta })],
      luz: libre ? luzDe('programa', estado) : 0,
    },
  );
}

/** Las que van de un objeto a otro. La de la variable va con el programa. */
function lasFlechas(estado: Estado): readonly Solido[] {
  const { deA, deB } = estado;
  const llega = SUELO + altoDe('c', estado) + 0.1;
  const sale = (cual: 'a' | 'b'): V3 => [
    OBJETOS[cual].x + OBJETOS[cual].casilla * 1.75,
    SUELO + altoDe(cual, estado) + 0.2,
    Z.objetos,
  ];
  const luz = (id: string): number => Math.max(0.2, luzDe(id, estado));
  return [
    ...flecha(
      'la-que-se-quita',
      'la-que-se-quita',
      sale('a'),
      [-MIDE.c / 2 + 0.5, llega, Z.objetos + 0.6],
      { tendida: deA, arco: 1.6, radio: 0.2 },
      { luz: luz('la-que-se-quita'), ...SUBE },
    ),
    ...flecha(
      'la-que-se-pone',
      'la-que-se-pone',
      sale('b'),
      [MIDE.c / 2 - 0.5, llega, Z.objetos + 0.6],
      { tendida: deB, arco: 1.6, radio: 0.2, material: 'oxido' },
      { luz: luz('la-que-se-pone'), ...SUBE },
    ),
  ];
}

function elRecolector({ recolector, mira }: Estado): readonly Solido[] {
  const agachado = recolector === 'agachado';
  const x = agachado ? 0 : OBJETOS[recolector].x;
  const alto = agachado ? 0.15 : PUENTE.alto;
  const luz = mira === 'gris' || mira === 'negro' || mira === 'blanco' ? 0.6 : 0;
  const pata = (lado: -1 | 1): Solido =>
    caja(
      `recolector-pata-${lado === 1 ? 'derecha' : 'izquierda'}`,
      'recolector',
      [x + lado * (PUENTE.ancho / 2 - 0.25), SUELO, Z.recolector],
      [0.5, alto, 1],
      'cobre',
      { luz },
    );
  return [
    pata(-1),
    pata(1),
    caja(
      'recolector',
      'recolector',
      [x, SUELO + alto, Z.recolector],
      [PUENTE.ancho, 0.4, PUENTE.fondo],
      'cobre',
      { impresos: [letra('recolector', 1.08, [0, 0], { letra: 'interfaz' })], luz },
    ),
  ];
}

/** La ficha del programa, delante del objeto que cambia, con la casilla de su variable del lado de `c`. */
const FICHA = { ancho: 9.4, casilla: 3.45, nombre: 2.05, rotulo: -1.75 } as const;

function elPrograma(estado: Estado): readonly Solido[] {
  const { programa, parado, deVariable } = estado;
  const x = programa === 'nada' ? 0 : OBJETOS[programa].x;
  const lado = programa === 'b' ? -1 : 1;
  const alto = parado ? 0.12 : 0.5;
  const tinta = parado ? 'tinta' : 'claro';
  const [deLaCasilla, encima] = [x + lado * FICHA.casilla, SUELO + alto];
  const escribe = ['la-que-se-pone', 'la-que-se-quita', 'programa'].includes(estado.mira ?? '') ? 0.6 : 0;
  const hacia: V3 =
    estado.nuevo === undefined
      ? [Math.sign(deLaCasilla) * 1.3, SUELO + altoDe('c', estado) + 0.1, Z.objetos + MIDE.fondo / 2 - 0.45]
      : [NUEVO.x + NUEVO.ancho / 2 - 0.45, SUELO + altoDelNuevo(estado) + 0.1, NUEVO.z + 0.55];
  return [
    caja(
      'programa',
      'programa',
      [x, SUELO, Z.programa],
      [FICHA.ancho, alto, 1.9],
      parado ? 'carton' : 'resina',
      {
        ...(parado && { tono: -0.35 }),
        impresos: [
          letra('programa', 1.05, [lado * FICHA.rotulo, 0], { letra: 'interfaz', tinta }),
          letra('x', 1.15, [lado * FICHA.nombre, 0], { tinta }),
        ],
        luz: escribe,
      },
    ),
    caja('variable', 'variable', [deLaCasilla, encima, Z.programa], [1.7, 0.14, 1.4], 'papel', {
      luz: luzDe('variable', estado),
    }),
    ...flecha(
      'la-de-la-variable',
      'variable',
      [deLaCasilla, encima + 0.14, Z.programa],
      hacia,
      { tendida: deVariable, arco: 0.9, radio: 0.2, material: 'aluminio' },
      { luz: luzDe('variable', estado, 0.8) },
    ),
  ];
}

/** La bandeja de pendientes: una ficha por cada objeto en gris. */
function pendientes(estado: Estado): readonly Solido[] {
  const luz = luzDe('pendientes', estado, 0.7);
  return [
    caja('pendientes-rotulo', 'pendientes', [-2.8, SUELO, Z.avisos], [6.1, 0.12, 1.8], 'papel', {
      impresos: [letra('pendientes', 0.95, [0, 0], { letra: 'interfaz' })],
      luz,
    }),
    ...NOMBRES.map((cual, i): Solido => {
      const esta = estado.color[cual] === 'gris';
      return caja(
        `pendiente-${cual}`,
        'pendientes',
        [1.25 + i * 1.9, SUELO, Z.avisos],
        [1.7, esta ? 0.6 : 0.05, 1.8],
        esta ? 'oxido' : 'carton',
        { tono: esta ? GRIS : -0.35, impresos: esta ? [letra(cual, 1.4)] : [] },
      );
    }),
  ];
}

const BARRERAS = [
  { id: 'de-borrado', dice: 'borrado', x: -11.4, ancho: 5.4, cubo: -7.5 },
  { id: 'de-insercion', dice: 'inserción', x: 11.9, ancho: 6.4, cubo: 7.5 },
] as const;

/** Un cubo de pintura y el tubo por el que llega al que pinta. Solo pinta el que avisa en este paso. */
function avisos(estado: Estado): readonly Solido[] {
  return BARRERAS.flatMap(({ id, dice, x, ancho, cubo }): readonly Solido[] => {
    const pinta = estado.barrera?.cual === id ? estado.barrera.pinta : null;
    const hacia = Math.sign(cubo);
    const suyo = pinta ?? 'c';
    const enX = OBJETOS[suyo].x - OBJETOS[suyo].casilla * 1.5;
    const ocupa = suyo === 'c' ? MIDE.c : MIDE.ancho;
    return [
      caja(`${id}-rotulo`, id, [x, SUELO, Z.avisos], [ancho, 0.5, 1.9], 'resina', {
        impresos: [letra(dice, 0.98, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
        luz: luzDe(id, estado, 0.8),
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
        mide: [1.5, pinta === null ? 1 : 0.5, 1.5],
        material: 'oxido',
        tono: GRIS,
      },
      ...flecha(
        `${id}-tubo`,
        id,
        [cubo - hacia * 0.8, SUELO + 0.5, Z.avisos + 0.3],
        [suyo === 'c' ? hacia * 2.1 : enX, SUELO + altoDe(suyo, estado) + 0.1, Z.objetos - 1.7],
        { tendida: pinta !== null, arco: 0.4, radio: 0.24, material: 'aluminio' },
        { luz: 0 },
      ),
      // La pintura sale del cubo y escurre alrededor del objeto.
      caja(
        `${id}-charco`,
        id,
        pinta === null ? [cubo, SUELO + 0.25, Z.avisos] : [OBJETOS[suyo].x, SUELO, Z.objetos],
        pinta === null ? [0.8, 0.3, 0.8] : [ocupa + 0.7, 0.08, MIDE.fondo + 0.7],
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
  suelo('suelo-programa', 'programa', [-15.6, 15.6], [3.9, 6.4], -0.15),
  ...NOMBRES.flatMap((cual) => objeto(cual, estado)),
  elNuevo(estado),
  ...lasFlechas(estado),
  ...elRecolector(estado),
  ...elPrograma(estado),
  ...pendientes(estado),
  ...avisos(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
