/**
 * Tres objetos con la cabecera a la misma altura: el 5, una partícula y su clase. Cada listón es una palabra de ocho bytes,
 * y las direcciones crecen hacia quien mira. La partícula tiene cuatro palabras por detrás de la suya, y el 5, ninguna.
 *
 * De la clase, que es mucho más larga, se ven las 22 palabras que siguen a su cabecera, a una escala menor. Las dos que
 * tienen nombre están en su sitio, a 48 y a 184 bytes del principio. Los demás números salen de `ejemplos/pyobject`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Los nombres que tiene la partícula, que es lo que dice su contador. */
  readonly nombres: 0 | 1 | 2;
  /** `n` está atado al 5. */
  readonly conN: boolean;
  /** La función que destruye partículas ha devuelto los 96 bytes. */
  readonly libre: boolean;
  /** Los trozos de la partícula que ya se han sumado. */
  readonly sumados: 0 | 1 | 2 | 3 | 4;
  readonly mira?: string;
}

export const REPOSO: Estado = { nombres: 1, conN: false, libre: false, sumados: 0 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-referencia-mas': [
    { ...REPOSO, mira: 'contador' },
    { ...REPOSO, nombres: 2, mira: 'contador' },
    { ...REPOSO, nombres: 2, mira: 'pagina' },
  ],
  'una-referencia-a-un-cinco': [
    { ...REPOSO, mira: 'contador-del-cinco' },
    { ...REPOSO, conN: true, mira: 'cinco' },
  ],
  'hasta-la-funcion': [
    { ...REPOSO, nombres: 0, mira: 'contador' },
    { ...REPOSO, nombres: 0, mira: 'puntero-al-tipo' },
    { ...REPOSO, nombres: 0, mira: 'destruir' },
    { ...REPOSO, nombres: 0, libre: true, mira: 'valores' },
  ],
  'lo-que-mide': [
    { ...REPOSO, sumados: 1 },
    { ...REPOSO, sumados: 2 },
    { ...REPOSO, sumados: 3 },
    { ...REPOSO, sumados: 4 },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const FILA = 1.28;
/** La palabra que está a tantos bytes de la dirección del objeto. */
const zDe = (byte: number): number => -2 + (byte / 8) * FILA;
/** A qué altura está cada trozo: unas gradas que bajan hacia quien mira. */
const NIVEL = { delante: 1.5, cabecera: 1.1, dentro: 0.7, relleno: 0.45 } as const;

/** Lo que mide a lo ancho una palabra. */
const PALABRA = 8.8;
const LISTON = { alto: 0.4, fondo: FILA - 0.12 } as const;
/** Por dónde empiezan las palabras de cada objeto. */
const X = { cinco: -16, particula: -4, clase: 7.4 } as const;
const NUMEROS = 2.1;

/** Todo lo que tiene letra o cordel se levanta a la vez. */
const SUBE: Mas = { aparte: [0, 0.45, 0], turno: 0.4 };

interface Trozo {
  readonly id: string;
  readonly x0: number;
  readonly nivel: number;
  readonly byte: number;
  /** En qué byte de la palabra empieza y cuántos ocupa. */
  readonly desde?: number;
  readonly bytes?: number;
  readonly dice: string;
  readonly cuerpo?: number;
  readonly material?: Material;
  readonly luz: number;
  /** Ya no es de nadie: queda una marca en el suelo. */
  readonly borrado?: boolean;
}

function liston({
  id,
  x0,
  nivel,
  byte,
  desde = 0,
  bytes = 8,
  dice,
  cuerpo = 1.02,
  material = 'papel',
  luz,
  borrado = false,
}: Trozo): Solido {
  const ancho = (bytes / 8) * PALABRA;
  return caja(
    id,
    id,
    [x0 + (desde / 8) * PALABRA + ancho / 2, nivel, zDe(byte)],
    [ancho - 0.1, borrado ? 0.04 : LISTON.alto, LISTON.fondo],
    borrado ? 'carton' : material,
    {
      tono: borrado ? -0.35 : 0,
      impresos: dice === '' || borrado ? [] : [letra(dice, cuerpo)],
      luz,
      ...(!borrado && SUBE),
    },
  );
}

/** El escalón en el que se apoyan las palabras que van del byte `de` al `a`. */
function escalon(
  id: string,
  pieza: string,
  [x0, x1]: readonly [number, number],
  [de, a]: readonly [number, number],
  nivel: number,
  mas: Mas & { readonly material?: Material } = {},
): Solido {
  const { material = 'carton', ...otras } = mas;
  const [z0, z1] = [zDe(de) - FILA / 2, zDe(a) - FILA / 2];
  return caja(id, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, nivel, z1 - z0], material, otras);
}

const DELANTE = [
  { id: 'debiles', byte: -32, dice: 'débiles 0' },
  { id: 'diccionario', byte: -24, dice: '__dict__ 0' },
  { id: 'siguiente', byte: -16, dice: '_gc_next' },
  { id: 'anterior', byte: -8, dice: '_gc_prev' },
] as const;
const VALORES = [
  { id: 'cuantos', byte: 16, dice: 'hay 2 de 3' },
  { id: 'valor-v', byte: 24, dice: 'v' },
  { id: 'valor-x', byte: 32, dice: 'x' },
  { id: 'valor-libre', byte: 40, dice: '0' },
  { id: 'orden', byte: 48, dice: 'orden' },
] as const;

/** Los cuatro trozos de la partícula, en el orden en que se suman. `getsizeof` se queda en el segundo. */
const TROZOS = [
  { pieza: 'cabecera', bytes: 16, de: 0, a: 16, nivel: NIVEL.cabecera },
  { pieza: 'delante', bytes: 32, de: -32, a: 0, nivel: NIVEL.delante },
  { pieza: 'valores', bytes: 40, de: 16, a: 56, nivel: NIVEL.dentro },
  { pieza: 'relleno', bytes: 8, de: 56, a: 64, nivel: NIVEL.relleno },
] as const;

function laParticula({ nombres, libre, sumados, mira }: Estado): readonly Solido[] {
  const x0 = X.particula;
  const [izquierda, derecha] = [x0 - NUMEROS, x0 + PALABRA];
  const sumado = (cual: number): number => (sumados > cual ? 1 : 0);
  const luzDe = (id: string, trozo: number): number => (mira === id ? 1 : sumado(trozo) * 0.7);
  const numero = (byte: number, pieza: string, nivel: number): Solido =>
    caja(
      `numero-${String(byte)}`,
      pieza,
      [izquierda + NUMEROS / 2, nivel, zDe(byte)],
      [NUMEROS - 0.15, 0.1, LISTON.fondo],
      'papel',
      { tono: -0.12, impresos: [letra(String(byte).replace('-', '−'), 0.96)] },
    );
  const pagina = { luz: mira === 'pagina' ? 0.8 : 0 };
  const cabecera = { x0, nivel: NIVEL.cabecera, material: 'cobre', borrado: libre } as const;
  return [
    caja(
      'pagina',
      'particula',
      [(izquierda + derecha) / 2, 0, zDe(12)],
      [derecha - izquierda + 0.6, 0.3, 12 * FILA + 0.5],
      'carton',
      { tono: -0.25, ...pagina },
    ),
    escalon('delante-escalon', 'delante', [izquierda, derecha], [-32, 0], NIVEL.delante, pagina),
    escalon('valores-escalon', 'valores', [izquierda, derecha], [16, 56], NIVEL.dentro, pagina),
    escalon('relleno-escalon', 'relleno', [izquierda, derecha], [56, 64], NIVEL.relleno, pagina),
    ...DELANTE.flatMap(({ id, byte, dice }) => [
      numero(byte, id, NIVEL.delante),
      liston({ id, x0, nivel: NIVEL.delante, byte, dice, luz: luzDe(id, 1), borrado: libre }),
    ]),
    numero(0, 'contador', NIVEL.cabecera),
    liston({
      ...cabecera,
      id: 'contador',
      byte: 0,
      bytes: 4,
      dice: String(nombres),
      luz: luzDe('contador', 0),
    }),
    liston({
      ...cabecera,
      id: 'desborde',
      byte: 0,
      desde: 4,
      bytes: 2,
      dice: '0',
      luz: luzDe('desborde', 0),
    }),
    liston({ ...cabecera, id: 'marcas', byte: 0, desde: 6, bytes: 2, dice: '0', luz: luzDe('marcas', 0) }),
    numero(8, 'puntero-al-tipo', NIVEL.cabecera),
    liston({ ...cabecera, id: 'puntero-al-tipo', byte: 8, dice: 'tipo', luz: luzDe('puntero-al-tipo', 0) }),
    ...VALORES.flatMap(({ id, byte, dice }) => [
      numero(byte, id, NIVEL.dentro),
      liston({
        id,
        x0,
        nivel: NIVEL.dentro,
        byte,
        dice,
        luz: mira === 'valores' && id.startsWith('valor-') && dice !== '0' ? 1 : luzDe(id, 2),
        borrado: libre && dice !== 'v' && dice !== 'x',
      }),
    ]),
    numero(56, 'relleno', NIVEL.relleno),
    // Ocho bytes que no usa nadie: el hueco se ve, y no lleva listón.
    caja(
      'relleno',
      'relleno',
      [x0 + PALABRA / 2, NIVEL.relleno, zDe(56)],
      [PALABRA - 0.1, 0.06, LISTON.fondo],
      'carton',
      { tono: -0.6, luz: sumado(3) },
    ),
    // Lo que mide cada trozo, al lado. En cobre, lo que cuenta `getsizeof`.
    ...TROZOS.map(({ pieza, bytes, de, a, nivel }, i) =>
      caja(
        `regla-${pieza}`,
        pieza,
        [derecha + 1.3, 0.3, (zDe(de) + zDe(a) - FILA) / 2],
        [1.8, nivel - 0.3 + (sumado(i) === 1 ? 0.45 : 0.1), ((a - de) / 8) * FILA - 0.12],
        i < 2 ? 'cobre' : 'papel',
        { impresos: [letra(String(bytes), 1.02, [0, i === 0 ? 0.55 : 0])], luz: sumado(i) },
      ),
    ),
  ];
}

function elCinco({ mira }: Estado): readonly Solido[] {
  const x0 = X.cinco;
  const luzDe = (id: string): number => (mira === id ? 1 : mira === 'cinco' ? 0.35 : 0);
  const cabecera = { x0, nivel: NIVEL.cabecera, material: 'cobre' } as const;
  const dentro = { x0, nivel: NIVEL.dentro } as const;
  return [
    escalon('cinco-escalon', 'cinco', [x0 - 0.15, x0 + PALABRA + 0.05], [16, 32], NIVEL.dentro),
    liston({
      ...cabecera,
      id: 'contador-del-cinco',
      byte: 0,
      bytes: 4,
      dice: '3·2³⁰',
      luz: luzDe('contador-del-cinco'),
    }),
    liston({
      ...cabecera,
      id: 'desborde-del-cinco',
      byte: 0,
      desde: 4,
      bytes: 2,
      dice: '0',
      luz: luzDe('desborde-del-cinco'),
    }),
    liston({
      ...cabecera,
      id: 'marcas-del-cinco',
      byte: 0,
      desde: 6,
      bytes: 2,
      dice: '5',
      luz: luzDe('marcas-del-cinco'),
    }),
    liston({ ...cabecera, id: 'tipo-del-cinco', byte: 8, dice: 'tipo int', luz: luzDe('tipo-del-cinco') }),
    liston({ ...dentro, id: 'etiqueta', byte: 16, dice: 'etiqueta 12', luz: luzDe('etiqueta') }),
    liston({ ...dentro, id: 'digito', byte: 24, bytes: 4, dice: '5', cuerpo: 1.2, luz: luzDe('digito') }),
  ];
}

/** Las palabras que siguen a la cabecera de la clase, apretadas. */
const APRETADAS = { cuantas: 22, paso: (6 * FILA) / 22 } as const;
/** A qué altura queda, entre ellas, la que está a tantos bytes del principio. */
const zApretada = (byte: number): number => zDe(16) - FILA / 2 + ((byte - 16) / 8 + 0.5) * APRETADAS.paso;

function laClase({ mira }: Estado): readonly Solido[] {
  const x0 = X.clase;
  const enMedio = x0 + PALABRA / 2;
  const funcion = (id: string, dice: string, byte: number): Solido =>
    caja(id, id, [enMedio, NIVEL.dentro + 0.3, zApretada(byte)], [PALABRA - 0.6, 0.4, 1.35], 'papel', {
      impresos: [letra(dice, 1.02)],
      luz: mira === id ? 1 : 0,
      ...SUBE,
    });
  const cabecera = { x0, nivel: NIVEL.cabecera, material: 'cobre' } as const;
  const suya = mira === 'puntero-al-tipo' ? 0.5 : 0;
  return [
    escalon('clase-escalon', 'clase', [x0 - 0.15, x0 + PALABRA + 0.05], [16, 64], NIVEL.dentro),
    {
      ...caja(
        'clase-palabras',
        'clase',
        [enMedio, NIVEL.dentro, zApretada(16)],
        [PALABRA - 0.1, 0.2, APRETADAS.paso - 0.09],
        'papel',
        { tono: -0.12 },
      ),
      copias: { cuantas: [1, 1, APRETADAS.cuantas], paso: [0, 0, APRETADAS.paso] },
    },
    caja('clase-rotulo', 'clase', [enMedio, 0, zDe(-11.5)], [PALABRA, NIVEL.cabecera + 0.3, 1.7], 'resina', {
      impresos: [letra('Particula', 1.15, [0, 0], { tinta: 'claro' })],
    }),
    {
      ...liston({ ...cabecera, id: 'cabecera-de-la-clase', byte: 0, dice: 'contador', luz: suya }),
      id: 'contador-de-la-clase',
    },
    {
      ...liston({ ...cabecera, id: 'cabecera-de-la-clase', byte: 8, dice: 'tipo type', luz: suya }),
      id: 'tipo-de-la-clase',
    },
    funcion('destruir', 'tp_dealloc', 48),
    funcion('recorrer', 'tp_traverse', 184),
  ];
}

/** La franja negra es la misma para los tres: los 16 bytes con los que empieza cualquier objeto. */
function laFranja(): readonly Solido[] {
  const tramos = [
    { pieza: 'cinco', de: X.cinco - 0.15, a: X.particula - NUMEROS },
    { pieza: 'cabecera', de: X.particula - NUMEROS, a: X.clase - 0.15 },
    { pieza: 'cabecera-de-la-clase', de: X.clase - 0.15, a: X.clase + PALABRA + 0.05 },
  ] as const;
  return tramos.map(({ pieza, de, a }) =>
    escalon(`franja-${pieza}`, pieza, [de, a], [0, 16], NIVEL.cabecera, { material: 'resina' }),
  );
}

interface Nombre {
  readonly id: string;
  readonly pieza: string;
  readonly dice: string;
  readonly en: readonly [x: number, z: number];
  /** Adónde lleva el cordel. */
  readonly a: V3;
  readonly atado: boolean;
  readonly luz: number;
}

/** Lo que levanta del suelo el tablero de los nombres. */
const TABLERO = 0.16;

/** Un nombre: una etiqueta con su cordel. Si no está, queda su hueco en el tablero. */
function nombre({ id, pieza, dice, en: [x, z], a, atado, luz }: Nombre): readonly Solido[] {
  const comun = { luz: atado ? Math.max(luz, 0.15) : 0, ...(atado && SUBE) };
  return [
    caja(`${id}-etiqueta`, pieza, [x, TABLERO, z], [2.9, atado ? 0.5 : 0.03, 1.9], 'papel', {
      tono: atado ? 0 : -0.25,
      impresos: atado ? [letra(dice, 1.3, [-0.45, 0])] : [],
      luz: atado ? luz : 0,
      ...(atado && SUBE),
    }),
    {
      id: `${id}-nudo`,
      pieza,
      forma: 'cilindro',
      en: [x + 0.85, atado ? TABLERO + 0.5 : 0, z],
      mide: [0.85, atado ? 0.3 : 0.02, 0.85],
      material: 'cobre',
      ...comun,
    },
    ...flecha(
      `${id}-cordel`,
      pieza,
      [x + 0.85, TABLERO + 0.7, z],
      a,
      { tendida: atado, arco: 1, radio: 0.13 },
      comun,
    ),
  ];
}

function losNombres({ nombres, conN, mira }: Estado): readonly Solido[] {
  const alContador = (dz: number): V3 => [X.particula - NUMEROS + 0.15, NIVEL.cabecera, zDe(0) + dz];
  const luz = mira === 'contador' ? 1 : 0;
  const comun = { pieza: 'contador', luz } as const;
  return [
    caja('nombres-tablero', 'contador', [-9.6, 0, -5.2], [3.5, TABLERO, 4.7], 'carton'),
    caja('n-tablero', 'cinco', [-14.4, 0, -5.2], [3.5, TABLERO, 2.5], 'carton'),
    ...nombre({ ...comun, id: 'p', dice: 'p', en: [-9.6, -6.3], a: alContador(-0.35), atado: nombres > 0 }),
    ...nombre({ ...comun, id: 'q', dice: 'q', en: [-9.6, -4.1], a: alContador(0.2), atado: nombres > 1 }),
    ...nombre({
      id: 'n',
      pieza: 'cinco',
      dice: 'n',
      en: [-14.4, -5.2],
      a: [-13.55, NIVEL.cabecera, zDe(0) - 0.6],
      atado: conN,
      luz: 1,
    }),
    ...flecha(
      'tipo-cordel',
      'puntero-al-tipo',
      [X.particula + PALABRA - 0.4, NIVEL.cabecera + LISTON.alto, zDe(8)],
      [X.clase + 0.3, NIVEL.cabecera + LISTON.alto, zDe(4)],
      { arco: 0.9, radio: 0.14 },
      { luz: mira === 'puntero-al-tipo' ? 1 : 0.15, ...SUBE },
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...laFranja(),
  ...elCinco(estado),
  ...laParticula(estado),
  ...laClase(estado),
  ...losNombres(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
