/**
 * Una mesa por intento, en el orden en que se probaron. En medio de cada una está la tarima, que es la sección crítica: quien
 * está subido está dentro. A los lados van las banderas, levantadas o bajadas, y delante corre el turno, que está del lado
 * de quien lo tiene. Cada mesa se ha parado donde se ve lo que le pasa: cuatro se rompen y en dos entra uno.
 *
 * Debajo, en grande, las tres variables con las que se hacen todas.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const INTENTOS = [
  'turno-estricto',
  'mirar-y-levantar',
  'levantar-y-mirar',
  'ceder-el-paso',
  'dekker',
  'peterson',
] as const;
type Intento = (typeof INTENTOS)[number];
const HILOS = ['a', 'b'] as const;
type Hilo = (typeof HILOS)[number];

interface Mesa {
  /** Dónde está cada hilo: subido a la tarima, al lado o en otra cosa. */
  readonly hilos: Readonly<Record<Hilo, 'dentro' | 'espera' | 'a-otra-cosa'>>;
  /** Hasta dónde está levantada cada bandera, de 0 a 1. */
  readonly banderas?: Readonly<Record<Hilo, number>>;
  readonly turno?: Hilo;
}

export interface Estado {
  readonly mesas: Readonly<Record<Intento, Mesa>>;
  /** Las tres variables de debajo. */
  readonly memoria: { readonly banderas: Readonly<Record<Hilo, number>>; readonly turno: Hilo };
  /** Lo que un intento toma de otro. */
  readonly toma: readonly string[];
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const LEVANTADAS = { a: 1, b: 1 } as const;
const ESPERAN = { a: 'espera', b: 'espera' } as const;

export const REPOSO: Estado = {
  mesas: {
    'turno-estricto': { hilos: { a: 'espera', b: 'a-otra-cosa' }, turno: 'b' },
    'mirar-y-levantar': { hilos: { a: 'dentro', b: 'dentro' }, banderas: LEVANTADAS },
    'levantar-y-mirar': { hilos: ESPERAN, banderas: LEVANTADAS },
    'ceder-el-paso': { hilos: ESPERAN, banderas: { a: 0.5, b: 0.5 } },
    dekker: { hilos: { a: 'espera', b: 'dentro' }, banderas: { a: 0, b: 1 }, turno: 'b' },
    peterson: { hilos: { a: 'dentro', b: 'espera' }, banderas: LEVANTADAS, turno: 'a' },
  },
  memoria: { banderas: LEVANTADAS, turno: 'a' },
  toma: [],
  luces: [],
};

/** Lo mismo en todas las mesas que lo tienen. */
const enTodas = (cual: 'turno' | 'bandera-a' | 'bandera-b'): readonly string[] =>
  INTENTOS.filter((intento) => {
    const { banderas, turno } = REPOSO.mesas[intento];
    return (cual === 'turno' ? turno : banderas) !== undefined;
  }).map((intento) => `${cual}-${intento}`);

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-intento-en-intento': [
    { ...REPOSO, luces: ['a-turno-estricto', 'turno-turno-estricto'] },
    { ...REPOSO, luces: ['a-mirar-y-levantar', 'b-mirar-y-levantar'] },
    { ...REPOSO, luces: ['bandera-a-levantar-y-mirar', 'bandera-b-levantar-y-mirar'] },
    {
      ...REPOSO,
      mesas: { ...REPOSO.mesas, 'ceder-el-paso': { hilos: ESPERAN, banderas: { a: 0, b: 0 } } },
      luces: ['bandera-a-ceder-el-paso', 'bandera-b-ceder-el-paso'],
    },
    {
      ...REPOSO,
      toma: ['toma-el-turno', 'toma-la-bandera'],
      luces: ['turno-dekker', 'bandera-a-dekker', 'toma-el-turno', 'toma-la-bandera'],
    },
    {
      ...REPOSO,
      toma: ['toma-avisar-antes'],
      luces: ['turno-peterson', 'a-peterson', 'toma-avisar-antes'],
    },
  ],
  'para-que-sirve-cada-variable': [
    {
      ...REPOSO,
      memoria: { banderas: { a: 1, b: 0 }, turno: 'a' },
      luces: ['bandera-a-memoria', ...enTodas('bandera-a')],
    },
    {
      ...REPOSO,
      memoria: { banderas: { a: 1, b: 0 }, turno: 'a' },
      luces: ['bandera-b-memoria', ...enTodas('bandera-b')],
    },
    { ...REPOSO, luces: ['turno-memoria', ...enTodas('turno')] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const MESA = { ancho: 10.8, fondo: 6.9, paso: 11.1 } as const;
const ANCHO = 2 * MESA.paso + MESA.ancho;
/** Las tres primeras van detrás y un escalón más arriba. */
const FILAS = [
  { alto: 1.6, z: -8.6 },
  { alto: 0.4, z: -1.5 },
] as const;
const TARIMA = { ancho: 4.7, alto: 0.5, fondo: 2.4 } as const;
const CARRETE = { ancho: 1.75, alto: 1.4 } as const;
const PALO = 2.6;
/** A qué distancia del centro de la mesa está cada palo. */
const AL_LADO = 5.15;
const TELA = { ancho: 1.15, alto: 0.95 } as const;
/** Desde el centro de la mesa, a lo hondo. */
const Z = { hilos: -1.9, turno: 0.35, letrero: 2.2 } as const;
const MEMORIA = { alto: 0.4, z: 4.4 } as const;

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

const mesaDe = (intento: Intento): V3 => {
  const lugar = INTENTOS.indexOf(intento);
  const { alto, z } = FILAS[lugar < 3 ? 0 : 1];
  return [((lugar % 3) - 1) * MESA.paso, alto, z];
};

/** De −1 a 1: A a la izquierda y B a la derecha. */
const LADO = { a: -1, b: 1 } as const;

/* ---- Lo que hay en una mesa ---- */

/*
 * Las banderas y el turno son la misma pieza en todas las mesas y en la memoria. Al mirar una se ve en cuáles se usa.
 */

/** Un hilo con su letra. El que está a otra cosa está tumbado, y ni mira ni espera. */
function elCarrete(
  id: string,
  pieza: string,
  dice: string,
  [x, y, z]: V3,
  { tumbado, luz }: { readonly tumbado: boolean; readonly luz: number },
): readonly Solido[] {
  const { ancho, alto } = CARRETE;
  const disco = (cual: string, sube: number, mide: V3, mas: Mas = {}): Solido => ({
    id: `${id}/${cual}`,
    pieza,
    forma: 'cilindro',
    en: tumbado ? [x, y + ancho / 2, z - alto / 2 + sube] : [x, y + sube, z],
    mide,
    giro: tumbado ? [90, 0, 0] : [0, 0, 0],
    material: 'carton',
    tono: tumbado ? -0.25 : 0.1,
    luz,
    ...mas,
  });
  return [
    disco('abajo', 0, [ancho, 0.2, ancho]),
    {
      ...disco('vueltas', 0.22, [ancho - 0.55, 0.2, ancho - 0.55]),
      material: 'cobre',
      copias: tumbado
        ? { cuantas: [1, 1, 4], paso: [0, 0, 0.24] }
        : { cuantas: [1, 4, 1], paso: [0, 0.24, 0] },
    },
    disco('arriba', alto - 0.2, [ancho, 0.2, ancho], {
      impresos: [letra(dice, 1.25, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** Un palo con su tela, que sube y baja. La tela va hacia dentro de la mesa. */
function laBandera(
  id: string,
  pieza: string,
  hilo: Hilo,
  [x, y, z]: V3,
  { alta, luz, veces = 1 }: { readonly alta: number; readonly luz: number; readonly veces?: number },
): readonly Solido[] {
  const [ancho, alto, palo] = [TELA.ancho * veces, TELA.alto * veces, PALO * veces];
  return [
    {
      ...{ id: `${id}/palo`, pieza, forma: 'cilindro', material: 'aluminio' },
      ...{ en: [x, y, z], mide: [0.18, palo, 0.18] },
    },
    caja(
      id,
      pieza,
      [x - LADO[hilo] * (ancho / 2 + 0.09), y + 0.12 + alta * (palo - alto - 0.12), z],
      [ancho, alto, 0.12],
      'laca',
      { luz, tono: 0.5 },
    ),
  ];
}

/** Un raíl con una ficha que está del lado de quien tiene el turno. */
function elTurno(
  id: string,
  pieza: string,
  de: Hilo,
  [x, y, z]: V3,
  { luz, veces = 1 }: { readonly luz: number; readonly veces?: number },
): readonly Solido[] {
  return [
    caja(`${id}/rail`, pieza, [x, y, z], [3.8 * veces, 0.12, 0.5 * veces], 'aluminio'),
    caja(id, pieza, [x + LADO[de] * 1.05 * veces, y + 0.12, z], [1.6 * veces, 0.4, 1.3 * veces], 'papel', {
      luz,
      impresos: [letra(de.toUpperCase(), 1.2 * veces, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

const DONDE_ESTA = { dentro: 1, espera: 3.35, 'a-otra-cosa': 4.4 } as const;

function laMesa(estado: Estado, intento: Intento, titulo: string, pasa: string): readonly Solido[] {
  const [x, y, z] = mesaDe(intento);
  const { hilos, banderas, turno } = estado.mesas[intento];
  const nadie = hilos.a !== 'dentro' && hilos.b !== 'dentro';
  return [
    caja(intento, intento, [x, 0, z], [MESA.ancho, y, MESA.fondo], 'carton'),
    caja(
      `tarima-${intento}`,
      intento,
      [x, y, z + Z.hilos],
      [TARIMA.ancho, TARIMA.alto, TARIMA.fondo],
      'oro',
      {
        impresos: nadie ? [letra('dentro', 1.26, [0, 0], { letra: 'interfaz' })] : [],
      },
    ),
    ...HILOS.flatMap((hilo) =>
      elCarrete(
        `${hilo}-${intento}`,
        intento,
        hilo.toUpperCase(),
        [
          x + LADO[hilo] * DONDE_ESTA[hilos[hilo]],
          y + (hilos[hilo] === 'dentro' ? TARIMA.alto : 0),
          z + Z.hilos,
        ],
        { tumbado: hilos[hilo] === 'a-otra-cosa', luz: luzDe(estado, `${hilo}-${intento}`) },
      ),
    ),
    ...(banderas === undefined
      ? []
      : HILOS.flatMap((hilo) => {
          const id = `bandera-${hilo}-${intento}`;
          return laBandera(
            id,
            `memoria/bandera-${hilo}`,
            hilo,
            [x + LADO[hilo] * AL_LADO, y, z + Z.hilos - 0.6],
            {
              alta: banderas[hilo],
              luz: luzDe(estado, id),
            },
          );
        })),
    ...(turno === undefined
      ? []
      : elTurno(`turno-${intento}`, 'memoria/turno', turno, [x, y, z + Z.turno], {
          luz: luzDe(estado, `turno-${intento}`),
        })),
    caja(`letrero-${intento}`, intento, [x, y, z + Z.letrero], [MESA.ancho - 0.4, 0.12, 2.3], 'papel', {
      impresos: [letra(titulo, 1.08, [0, -0.56], { letra: 'interfaz' }), letra(pasa, 1.03, [0, 0.62])],
    }),
  ];
}

/* ---- Las tres variables ---- */

function laMemoria(estado: Estado): readonly Solido[] {
  const { banderas, turno } = estado.memoria;
  const rotulo = (cual: string, x: number, dice: string): Solido =>
    dePie(`rotulo-${cual}`, `memoria/${cual}`, [x, 0, MEMORIA.z + 2.9], [MESA.ancho, 1.7, 0.3], 'carton', {
      renglones: [dice],
      cuerpo: 1.15,
      letra: 'interfaz',
      echada: 38,
      tono: -0.2,
    });
  return [
    caja('memoria', 'memoria', [0, 0, MEMORIA.z], [ANCHO, MEMORIA.alto, 4], 'oxido'),
    ...HILOS.flatMap((hilo) =>
      laBandera(
        `bandera-${hilo}-memoria`,
        `memoria/bandera-${hilo}`,
        hilo,
        [LADO[hilo] * (MESA.paso + 0.6), MEMORIA.alto, MEMORIA.z + 0.7],
        { alta: banderas[hilo], luz: luzDe(estado, `bandera-${hilo}-memoria`), veces: 1.1 },
      ),
    ),
    ...elTurno('turno-memoria', 'memoria/turno', turno, [0, MEMORIA.alto, MEMORIA.z], {
      luz: luzDe(estado, 'turno-memoria'),
      veces: 1.3,
    }),
    rotulo('bandera-a', -MESA.paso, 'bandera de A'),
    rotulo('turno', 0, 'turno'),
    rotulo('bandera-b', MESA.paso, 'bandera de B'),
  ];
}

/* ---- Lo que toma cada uno ---- */

function loQueToma({ toma, luces }: Estado): readonly Solido[] {
  const cordel = (id: string, pieza: string, de: V3, a: V3, arco: number): readonly Solido[] =>
    flecha(
      id,
      pieza,
      de,
      a,
      { tendida: toma.includes(id), arco, radio: 0.13 },
      { luz: luces.includes(id) ? 1 : 0 },
    );
  const [ux, uy, uz] = mesaDe('turno-estricto');
  const [lx, ly, lz] = mesaDe('levantar-y-mirar');
  const [cx, cy, cz] = mesaDe('ceder-el-paso');
  const [dx, dy, dz] = mesaDe('dekker');
  const [px, py, pz] = mesaDe('peterson');
  return [
    ...cordel(
      'toma-el-turno',
      'dekker',
      [ux + 1.9, uy + 0.4, uz + Z.turno],
      [dx + 0.4, dy + 0.52, dz + Z.turno],
      2,
    ),
    ...cordel(
      'toma-la-bandera',
      'dekker',
      [cx + AL_LADO, cy + PALO, cz + Z.hilos - 0.6],
      [dx - AL_LADO + 0.6, dy + TELA.alto + 0.12, dz + Z.hilos - 0.6],
      1,
    ),
    ...cordel(
      'toma-avisar-antes',
      'peterson',
      [lx + AL_LADO, ly + PALO, lz + Z.hilos - 0.6],
      [px + AL_LADO, py + PALO, pz + Z.hilos - 0.6],
      1.5,
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...laMesa(estado, 'turno-estricto', 'un turno', 'hay que alternar'),
  ...laMesa(estado, 'mirar-y-levantar', 'mirar y levantar', 'entran los dos'),
  ...laMesa(estado, 'levantar-y-mirar', 'levantar y mirar', 'esperan los dos'),
  ...laMesa(estado, 'ceder-el-paso', 'ceder el paso', 'ceden los dos'),
  ...laMesa(estado, 'dekker', 'Dekker', 'el turno decide'),
  ...laMesa(estado, 'peterson', 'Peterson', 'espera el último'),
  ...laMemoria(estado),
  ...loQueToma(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -6, altura: 49 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
