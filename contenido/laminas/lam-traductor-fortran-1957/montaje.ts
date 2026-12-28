/**
 * Las seis secciones son mesas altas, y lo que se pasan de una a otra va en bandejas bajas. Se lee como dos renglones: en
 * el de detrás se escribe el programa y en el de delante se arregla. Por todas pasa la misma sentencia, la que suma `A(I)`
 * dentro de un `DO`, así que en cada mesa se ve qué le han hecho.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enFila, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En el orden en que se hacen. Lo que está sin hacer deja vacía su mesa. */
const HECHO = [
  'tarjetas',
  'uno',
  'compail',
  'tablas',
  'dos',
  'compdo',
  'tres',
  'cuatro',
  'pred',
  'cinco',
  'indices',
  'seis',
  'binario',
] as const;
type Hecho = (typeof HECHO)[number];

export interface Estado {
  readonly hechas: readonly Hecho[];
  readonly mira?: readonly string[];
  readonly hilos: readonly Hilo[];
}

const HILOS = [
  'tarjetas-uno',
  'uno-compail',
  'uno-tablas',
  'tablas-dos',
  'dos-compdo',
  'compail-tres',
  'compdo-tres',
  'tres-cuatro',
  'cuatro-pred',
  'pred-cinco',
  'cinco-indices',
  'cinco-seis',
  'seis-binario',
] as const;
type Hilo = (typeof HILOS)[number];
export const REPOSO: Estado = { hechas: HECHO, hilos: HILOS };

const hasta = (cual: Hecho): readonly Hecho[] => HECHO.slice(0, HECHO.indexOf(cual) + 1);
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-suma-en-un-bucle': [
    { hechas: ['tarjetas'], mira: ['tarjetas'], hilos: [] },
    { hechas: hasta('uno'), mira: ['uno/niveles'], hilos: ['tarjetas-uno'] },
    {
      hechas: hasta('tablas'),
      mira: ['uno/subindices', 'compail/1', 'tablas/1'],
      hilos: ['uno-compail', 'uno-tablas'],
    },
    { hechas: hasta('compdo'), mira: ['dos', 'compdo'], hilos: ['tablas-dos', 'dos-compdo'] },
    { hechas: hasta('tres'), mira: ['tres'], hilos: ['compail-tres', 'compdo-tres'] },
    {
      hechas: hasta('pred'),
      mira: ['cuatro/simulacion', 'pred/1'],
      hilos: ['tres-cuatro', 'cuatro-pred'],
    },
    { hechas: hasta('indices'), mira: ['cinco', 'indices/0'], hilos: ['pred-cinco', 'cinco-indices'] },
    { hechas: hasta('seis'), mira: ['seis'], hilos: ['cinco-seis'] },
    { hechas: HECHO, mira: ['binario/por-corregir'], hilos: ['seis-binario'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const CUERPO = 1.6;
const DE_ROTULO = 1.7;
const RENGLON = 2.1;
const ROTULO = 1.9;
const MARGEN = 0.4;
const ENTRE = 1.4;
/** Las secciones se levantan más que las bandejas en las que dejan lo suyo. */
const ALTO = { seccion: 1.2, bandeja: 0.4 } as const;

const fondoDe = (renglones: number): number => ROTULO + renglones * RENGLON + 2 * MARGEN;

/* — Dónde va cada mesa ———————————————————————————————————————————————————————————— */

interface Tarjeta {
  /** Si no se dice, es de la pieza de la mesa. */
  readonly pieza?: string;
  readonly texto: string;
}
interface Mesa {
  readonly id: Hecho;
  readonly clase: keyof typeof ALTO;
  readonly rotulo: string;
  readonly x: number;
  readonly ancho: number;
  readonly z: number;
  readonly renglones: number;
  /** Una por renglón. */
  readonly tarjetas?: readonly Tarjeta[];
}

const IZQUIERDA = -31.9;
const DETRAS = -17;
/** Lo que no son fórmulas va por delante, de las tablas a los bucles. */
const TABLAS_Z = DETRAS + fondoDe(3) + 1;
const DELANTE = TABLAS_Z + fondoDe(2) + 2.4;

const TARJETAS = { x: IZQUIERDA, ancho: 13 } as const;
/** Más lejos de las tarjetas, que está más alta y las taparía. */
const UNO_X = TARJETAS.x + TARJETAS.ancho + 2.2;
const COMPAIL_X = UNO_X + 8.6 + ENTRE;
const DOS_X = COMPAIL_X + 10.5 + ENTRE;
const COMPDO_X = DOS_X + 8.8 + ENTRE;
const TRES_X = COMPDO_X + 6.6 + ENTRE;

const PRED_X = IZQUIERDA + 10 + ENTRE;
const CINCO_X = PRED_X + 9.4 + ENTRE;
const INDICES_X = CINCO_X + 11 + ENTRE;
const SEIS_X = INDICES_X + 7.6 + ENTRE;
const BINARIO_X = SEIS_X + 9.4 + ENTRE;

const CUENTAS = ['trae SUM', 'suma A, I', 'guarda SUM'] as const;
const VUELTAS = ['I = 1', 'I + 1', '¿van 5?'] as const;

const MESAS = [
  {
    id: 'uno',
    clase: 'seccion',
    rotulo: '1 leer',
    x: UNO_X,
    ancho: 8.6,
    z: DETRAS + 5,
    renglones: 2,
    tarjetas: [
      { pieza: 'uno/niveles', texto: 'SUM + A(I)' },
      { pieza: 'uno/subindices', texto: 'A(I)' },
    ],
  },
  {
    id: 'compail',
    clase: 'bandeja',
    rotulo: 'COMPAIL',
    x: COMPAIL_X,
    ancho: 8.6,
    z: DETRAS,
    renglones: 3,
    tarjetas: CUENTAS.map((texto) => ({ texto })),
  },
  {
    id: 'tablas',
    clase: 'bandeja',
    rotulo: 'tablas',
    x: COMPAIL_X,
    ancho: 10.5,
    z: TABLAS_Z,
    renglones: 2,
    tarjetas: [{ texto: 'DO 3 I = 1, 5' }, { texto: 'A(I)' }],
  },
  {
    id: 'dos',
    clase: 'seccion',
    rotulo: '2 bucles',
    x: DOS_X,
    ancho: 8.8,
    z: TABLAS_Z + 1.2,
    renglones: 1,
  },
  {
    id: 'compdo',
    clase: 'bandeja',
    rotulo: 'COMPDO',
    x: COMPDO_X,
    ancho: 6.6,
    z: TABLAS_Z + fondoDe(2) - fondoDe(3),
    renglones: 3,
    tarjetas: VUELTAS.map((texto) => ({ texto })),
  },
  {
    id: 'tres',
    clase: 'seccion',
    rotulo: '3 juntar',
    x: TRES_X,
    ancho: 8.6,
    z: TABLAS_Z + fondoDe(2) - fondoDe(6),
    renglones: 6,
    // El programa entero, en el orden en que se ejecuta.
    tarjetas: [VUELTAS[0], ...CUENTAS, VUELTAS[1], VUELTAS[2]].map((texto) => ({ texto })),
  },
  {
    id: 'cuatro',
    clase: 'seccion',
    rotulo: '4 contar',
    x: IZQUIERDA,
    ancho: 10,
    z: DELANTE,
    renglones: 2,
  },
  {
    id: 'pred',
    clase: 'bandeja',
    rotulo: 'PRED',
    x: PRED_X,
    ancho: 9.4,
    z: DELANTE,
    renglones: 3,
    tarjetas: [{ texto: 'de A a B: 1' }, { texto: 'de B a B: 4' }, { texto: 'de B a C: 1' }],
  },
  {
    id: 'cinco',
    clase: 'seccion',
    rotulo: '5 repartir',
    x: CINCO_X,
    ancho: 11,
    z: DELANTE,
    renglones: 2,
    tarjetas: [
      { pieza: 'cinco/regiones', texto: 'primero, B' },
      { pieza: 'cinco/a-quien-se-echa', texto: 'no sale nadie' },
    ],
  },
  { id: 'indices', clase: 'bandeja', rotulo: 'índices', x: INDICES_X, ancho: 7.6, z: DELANTE, renglones: 1 },
  {
    id: 'seis',
    clase: 'seccion',
    rotulo: '6 ensamblar',
    x: SEIS_X,
    ancho: 9.4,
    z: DELANTE,
    renglones: 2,
    tarjetas: [{ texto: 'nombres' }, { texto: 'números' }],
  },
  { id: 'binario', clase: 'bandeja', rotulo: 'binario', x: BINARIO_X, ancho: 8.6, z: DELANTE, renglones: 2 },
] as const satisfies readonly Mesa[];

const mesaDe = (cual: Hecho): Mesa => MESAS.find(({ id }) => id === cual) ?? MESAS[0];
const renglonZ = ({ z }: Mesa, renglon: number): number => z + MARGEN + ROTULO + (renglon + 0.5) * RENGLON;
const alturaDe = ({ clase }: Mesa): number => ALTO[clase];
/** Las de una misma mesa se apartan a la vez. */
const apartado = (cual: Hecho): Mas => ({ aparte: [0, 1.2, 0], turno: HECHO.indexOf(cual) * 0.08 });
const luzDe = ({ mira = [] }: Estado, id: string, pieza: string): number =>
  mira.includes(id) || mira.includes(pieza) ? 1 : 0;

function mesa(una: Mesa, estado: Estado): readonly Solido[] {
  const { id, rotulo, x, ancho, z, renglones, tarjetas = [] } = una;
  const fondo = fondoDe(renglones);
  const alto = alturaDe(una);
  const luz = luzDe(estado, id, id);
  return [
    caja(`mesa-${id}`, id, [x + ancho / 2, 0, z + fondo / 2], [ancho, alto, fondo], 'carton', {
      luz: luz * 0.4,
    }),
    caja(
      `rotulo-${id}`,
      id,
      [x + ancho / 2, alto, z + MARGEN + ROTULO / 2 - 0.1],
      [ancho - 2 * MARGEN, 0.1, ROTULO - 0.2],
      'carton',
      { ...apartado(id), tono: CLARO, luz, impresos: [letra(rotulo, DE_ROTULO, [0, -0.18])] },
    ),
    ...(estado.hechas.includes(id)
      ? tarjetas.map(({ pieza = id, texto }, i) =>
          caja(
            `${id}/${String(i)}`,
            pieza,
            [x + ancho / 2, alto, renglonZ(una, i)],
            [ancho - 2 * MARGEN, 0.5, RENGLON - 0.2],
            'papel',
            {
              ...apartado(id),
              luz: luzDe(estado, `${id}/${String(i)}`, pieza),
              impresos: [letra(texto, CUERPO)],
            },
          ),
        )
      : []),
  ];
}

/* — Lo que no son tarjetas ———————————————————————————————————————————————————————— */

/** El mazo, en escalera. Encima de todas, la sentencia que se sigue. */
const LINEAS = ['DIMENSION A(5)', 'DO 3 I = 1, 5', '3 SUM = SUM + A(I)'] as const;
const MAZO_Z = DETRAS + 5.4;
const mazo = (estado: Estado): readonly Solido[] =>
  LINEAS.map((texto, i) =>
    caja(
      `tarjetas/${String(i)}`,
      'tarjetas',
      [TARJETAS.x + TARJETAS.ancho / 2, i * 0.32, MAZO_Z + i * 2.1],
      [TARJETAS.ancho, 0.3, 3],
      'papel',
      {
        aparte: [0, 0.5 + i * 0.6, 0],
        turno: 0,
        luz: luzDe(estado, `tarjetas/${String(i)}`, 'tarjetas') * (i === 0 ? 0 : 1),
        // Por detrás la tapa la siguiente, y de la última sale un hilo.
        impresos: [letra(texto, CUERPO, i === LINEAS.length - 1 ? [-0.2, -0.1] : [0, -0.45])],
      },
    ),
  );

/** Las cinco vueltas del `DO`, y el hilo que lleva de la última a la primera. */
function vueltas(estado: Estado): readonly Solido[] {
  if (!estado.hechas.includes('dos')) return [];
  const una = mesaDe('dos');
  const alto = alturaDe(una);
  const paso = (una.ancho - 2 * MARGEN) / 5;
  const sitios = enFila(5, paso, [una.x + una.ancho / 2, alto, renglonZ(una, 0)]);
  return sitios.map((en, i) =>
    caja(`dos/${String(i)}`, 'dos', en, [paso - 0.14, 0.5, RENGLON - 0.2], 'papel', {
      ...apartado('dos'),
      luz: luzDe(estado, 'dos', 'dos'),
      impresos: [letra(String(i + 1), CUERPO)],
    }),
  );
}

/** Los tres bloques del ejemplo, y por dónde se pasa de uno a otro. */
function bloques(estado: Estado): readonly Solido[] {
  if (!estado.hechas.includes('cuatro')) return [];
  const una = mesaDe('cuatro');
  const alto = alturaDe(una);
  const z = renglonZ(una, 1) + 0.1;
  const sitios = enFila(3, 3.3, [una.x + una.ancho / 2, alto, z]);
  const luz = luzDe(estado, 'cuatro/simulacion', 'cuatro/simulacion');
  const arriba = alto + 0.9;
  const [a, b, c] = sitios.map(([x]) => x);
  if (a === undefined || b === undefined || c === undefined) return [];
  const va = (id: string, de: V3, hacia: V3, arco: number, enciende: number): readonly Solido[] =>
    flecha(
      id,
      'cuatro/simulacion',
      de,
      hacia,
      { arco, radio: 0.11 },
      { ...apartado('cuatro'), luz: enciende },
    );
  return [
    ...sitios.map((en, i) =>
      caja(`cuatro/${String(i)}`, 'cuatro/bloque', en, [2.2, 0.9, 2.2], 'papel', {
        ...apartado('cuatro'),
        luz: luzDe(estado, `cuatro/${String(i)}`, 'cuatro/bloque'),
        impresos: [letra(['A', 'B', 'C'][i] ?? '', CUERPO)],
      }),
    ),
    ...va('paso-a-b', [a + 0.9, arriba, z - 0.6], [b - 0.9, arriba, z - 0.6], 0.5, 0),
    ...va('paso-b-c', [b + 0.9, arriba, z - 0.6], [c - 0.9, arriba, z - 0.6], 0.5, 0),
    // De B a B: sale por un lado y vuelve a entrar por el otro.
    ...va('paso-b-b', [b + 0.8, arriba, z - 1], [b - 0.8, arriba, z - 1], 1.4, luz),
  ];
}

/** Los tres registros. En este programa solo hay un índice que guardar. */
function registros(estado: Estado): readonly Solido[] {
  const una = mesaDe('indices');
  const alto = alturaDe(una);
  const paso = (una.ancho - 2 * MARGEN) / 3;
  const sitios = enFila(3, paso, [una.x + una.ancho / 2, alto, renglonZ(una, 0)]);
  return sitios.flatMap((en, i): readonly Solido[] => [
    caja(`registro-${String(i)}`, 'indices', en, [paso - 0.2, 0.06, RENGLON - 0.2], 'carton', {
      tono: -0.25,
    }),
    ...(i === 0 && estado.hechas.includes('indices')
      ? [
          caja('indices/0', 'indices', en, [paso - 0.2, 0.6, RENGLON - 0.2], 'papel', {
            ...apartado('indices'),
            luz: luzDe(estado, 'indices/0', 'indices'),
            impresos: [letra('I', CUERPO)],
          }),
        ]
      : []),
  ]);
}

/** Una casilla por instrucción, ya en números. En la que suma `A` queda un hueco, que es la dirección por corregir. */
const LA_QUE_SUMA = 2;
function acabado(estado: Estado): readonly Solido[] {
  if (!estado.hechas.includes('binario')) return [];
  const una = mesaDe('binario');
  const alto = alturaDe(una);
  const paso = (una.ancho - 2 * MARGEN) / 3;
  const mas = apartado('binario');
  return [0, 1].flatMap((renglon) =>
    enFila(3, paso, [una.x + una.ancho / 2, alto, renglonZ(una, renglon)]).flatMap(
      (en, i): readonly Solido[] => {
        const cual = renglon * 3 + i;
        const ancho = paso - 0.2;
        const fondo = RENGLON - 0.2;
        if (cual !== LA_QUE_SUMA)
          return [caja(`binario/${String(cual)}`, 'binario', en, [ancho, 0.5, fondo], 'papel', mas)];
        const luz = luzDe(estado, 'binario/por-corregir', 'binario');
        const [x, y, z] = en;
        const canto = 0.3;
        return (
          [
            [0, -(fondo - canto) / 2, ancho, canto],
            [0, (fondo - canto) / 2, ancho, canto],
            [-(ancho - canto) / 2, 0, canto, fondo - 2 * canto],
            [(ancho - canto) / 2, 0, canto, fondo - 2 * canto],
          ] as const
        ).map(([dx, dz, mideX, mideZ], lado) =>
          caja(
            `binario/hueco-${String(lado)}`,
            'binario',
            [x + dx, y, z + dz],
            [mideX, 0.5, mideZ],
            'papel',
            { ...mas, luz },
          ),
        );
      },
    ),
  );
}

/* — Los hilos ————————————————————————————————————————————————————————————————————— */

/** El punto de un borde de la mesa, a la altura de un renglón. */
const borde = (cual: Hecho, lado: 'izquierda' | 'derecha', renglon: number, dz = 0): V3 => {
  const una = mesaDe(cual);
  return [
    lado === 'izquierda' ? una.x + 0.15 : una.x + una.ancho - 0.15,
    alturaDe(una) + 0.05,
    renglonZ(una, renglon) + dz,
  ];
};
const enElSuelo = ([x]: V3, z: number): V3 => [x, 0.2, z];
const porDelanteDe = (cual: Hecho): V3 => {
  const una = mesaDe(cual);
  return [una.x + una.ancho / 2, alturaDe(una) + 0.05, una.z + fondoDe(una.renglones) - 0.15];
};
const RENGLON_DE_VUELTA = DELANTE - 1.2;
const PASILLO = DELANTE + fondoDe(2) + 1;

const RUTAS: Readonly<Record<Hilo, readonly V3[]>> = {
  'tarjetas-uno': [[TARJETAS.x + TARJETAS.ancho - 0.2, 0.9, MAZO_Z + 5.2], borde('uno', 'izquierda', 1)],
  'uno-compail': [borde('uno', 'derecha', 0), borde('compail', 'izquierda', 1)],
  'uno-tablas': [borde('uno', 'derecha', 1), borde('tablas', 'izquierda', 0)],
  'tablas-dos': [borde('tablas', 'derecha', 0, 0.6), borde('dos', 'izquierda', 0)],
  'dos-compdo': [borde('dos', 'derecha', 0), borde('compdo', 'izquierda', 1)],
  'compail-tres': [borde('compail', 'derecha', 1), borde('tres', 'izquierda', 1)],
  'compdo-tres': [borde('compdo', 'derecha', 1), borde('tres', 'izquierda', 4)],
  // Como al acabar un renglón: se vuelve a la izquierda y se sigue por el de abajo.
  'tres-cuatro': [
    porDelanteDe('tres'),
    enElSuelo(porDelanteDe('tres'), RENGLON_DE_VUELTA),
    enElSuelo(porDelanteDe('cuatro'), RENGLON_DE_VUELTA),
    [porDelanteDe('cuatro')[0], ALTO.seccion + 0.05, DELANTE + 0.15],
  ],
  'cuatro-pred': [borde('cuatro', 'derecha', 1), borde('pred', 'izquierda', 1)],
  'pred-cinco': [borde('pred', 'derecha', 1), borde('cinco', 'izquierda', 1)],
  'cinco-indices': [borde('cinco', 'derecha', 0), borde('indices', 'izquierda', 0)],
  // Por delante de los índices, que están en medio.
  'cinco-seis': [
    porDelanteDe('cinco'),
    enElSuelo(porDelanteDe('cinco'), PASILLO),
    enElSuelo(porDelanteDe('seis'), PASILLO),
    porDelanteDe('seis'),
  ],
  'seis-binario': [borde('seis', 'derecha', 1), borde('binario', 'izquierda', 1)],
};

const hilos = ({ hilos: tendidos, mira = [] }: Estado): readonly Solido[] =>
  tendidos.flatMap((cual) => {
    const puntos = RUTAS[cual];
    const [de, a, ...mas] = puntos;
    if (de === undefined || a === undefined) return [];
    const luz = mira.length > 0 ? 1 : 0;
    return mas.length === 0
      ? flecha(`hilo-${cual}`, null, de, a, { arco: 0.6, radio: 0.12 }, { luz })
      : flechaConCodos(`hilo-${cual}`, null, puntos, { radio: 0.12 }, { luz });
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...mazo(estado),
  ...MESAS.flatMap((una) => mesa(una, estado)),
  ...vueltas(estado),
  ...bloques(estado),
  ...registros(estado),
  ...acabado(estado),
  ...hilos(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 57 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
