/**
 * Un hueco del montón, las dos partículas que pasan por él y la caché que las confunde.
 *
 * El hueco es una bandeja de 24 unidades de ancho, una por byte. Dentro solo cabe una partícula cada vez, así que
 * al liberar la 7 sale por arriba y la 8 entra en el mismo sitio. A la derecha, la caché guarda tres fichas. Las dos
 * comparaciones son mesas con dos fichas enfrentadas: la de las direcciones casa siempre, y la de las generaciones,
 * solo si dentro del hueco sigue estando la de antes.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es medio centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

export const MOMENTOS = ['vive-la-7', 'libre', 'vive-la-8'] as const;
export type Momento = (typeof MOMENTOS)[number];

export interface Estado {
  readonly momento: Momento;
  /** Con generación, `energia` compara también el número que cada partícula recibió al nacer. */
  readonly conGeneracion: boolean;
}

export const REPOSO: Estado = { momento: 'vive-la-8', conGeneracion: true };

/** En qué momento está el hueco en cada paso: la 7 vive, se libera y en su sitio nace la 8. */
const MOMENTO_DEL_PASO = {
  'sin-generacion': ['vive-la-7', 'vive-la-7', 'libre', 'vive-la-8', 'vive-la-8', 'vive-la-8'],
  'con-generacion': ['vive-la-7', 'vive-la-7', 'vive-la-8', 'vive-la-8', 'vive-la-8', 'vive-la-8'],
} as const satisfies Readonly<Record<string, readonly Momento[]>>;

export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(MOMENTO_DEL_PASO, recorrido);
  return {
    momento: suPaso<Momento>(MOMENTO_DEL_PASO[suyo], paso),
    conGeneracion: suyo === 'con-generacion',
  };
}) satisfies EstadoDelPaso<Estado>;

/** Lo que mide una partícula en el programa: 24 bytes. */
export const BYTES = 24;
/** Dónde está la generación en la `struct`, detrás de los cuatro bytes de `id`. */
export const GENERACION = { desde: 4, bytes: 4 } as const;
const enElByte = (centro: number, byte: number): number => centro - BYTES / 2 + byte;
const HUECO = { x: -10, z: 0 } as const;
const CACHE = { x: 20, z: 0 } as const;
const COMPARAR = { x: 6, z: 15 } as const;

type Punto = readonly [x: number, y: number, z: number];

interface Particula {
  readonly pieza: 'siete' | 'ocho';
  readonly generacion: number;
  readonly rotulo: string;
  readonly energia: string;
}

const PARTICULAS: readonly Particula[] = [
  { pieza: 'siete', generacion: 1, rotulo: 'partícula 7', energia: '9 J' },
  { pieza: 'ocho', generacion: 2, rotulo: 'partícula 8', energia: '100 J' },
];

/** Dónde está cada una: la que vive, dentro; la que ya murió, levantada detrás; la que no ha nacido, en ningún sitio. */
export function sitioDe(pieza: 'siete' | 'ocho', momento: Momento): Punto | null {
  if (pieza === 'ocho') return momento === 'vive-la-8' ? [HUECO.x, 0.8, HUECO.z] : null;
  return momento === 'vive-la-7' ? [HUECO.x, 0.8, HUECO.z] : [HUECO.x, 7, HUECO.z - 12];
}

function particula({ pieza, generacion, rotulo, energia }: Particula, estado: Estado): readonly Solido[] {
  const sitio = sitioDe(pieza, estado.momento);
  if (sitio === null) return [];
  const [x, y, z] = sitio;
  const viva = y < 1;
  const cuerpo: Solido = {
    id: pieza,
    pieza,
    forma: 'caja',
    en: sitio,
    mide: [BYTES - 1.2, 2.4, 6],
    material: 'papel',
    tono: viva ? 0.15 : -0.35,
    luz: viva ? 0.4 : 0,
    impresos: [
      { texto: rotulo, en: [4, -0.9], cuerpo: 1.5 },
      { texto: energia, en: [4, 1.3], cuerpo: 1.3 },
    ],
    aparte: [0, viva ? 5 : 9, 0],
    turno: viva ? 0.4 : 0.1,
  };
  if (!estado.conGeneracion) return [cuerpo];
  return [
    cuerpo,
    {
      id: `generacion-${pieza}`,
      pieza: `generacion-${pieza}`,
      forma: 'cilindro',
      en: [enElByte(x, GENERACION.desde + GENERACION.bytes / 2), y + 2.45, z],
      mide: [GENERACION.bytes, 0.6, 4],
      material: 'dato',
      luz: viva ? 1 : 0.2,
      impresos: [{ texto: String(generacion), en: [0, 0], cuerpo: 2.4 }],
      aparte: [0, viva ? 8 : 12, 0],
      turno: viva ? 0.2 : 0,
    },
  ];
}

const hilo = (id: string, pieza: string, en: Punto, hasta: Punto, arco: number): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  arco,
  radio: 0.09,
  material: 'cobre',
});

interface Ficha {
  readonly pieza: string;
  readonly texto: string;
  readonly fila: number;
}

const fichasDeLaCache = (conGeneracion: boolean): readonly Ficha[] => [
  { pieza: 'ultima', texto: 'ultima: 0x10', fila: 0 },
  { pieza: 'calculada', texto: 'calculada: 9 J', fila: 1 },
  ...(conGeneracion ? [{ pieza: 'generacion-vista', texto: 'generación: 1', fila: 2 }] : []),
];

function cache({ conGeneracion }: Estado): readonly Solido[] {
  return [
    {
      id: 'cache',
      pieza: 'cache',
      forma: 'caja',
      en: [CACHE.x, 0, CACHE.z],
      mide: [14, 0.6, 14],
      material: 'carton',
      impresos: [{ texto: 'energia recuerda', en: [0, -6], cuerpo: 1.1 }],
      turno: 1,
    },
    ...fichasDeLaCache(conGeneracion).map(({ pieza, texto, fila }): Solido => ({
      id: pieza,
      pieza,
      forma: 'caja',
      en: [CACHE.x, 0.65, CACHE.z - 3 + fila * 3.6],
      mide: [12, 1, 3],
      material: 'papel',
      luz: pieza === 'calculada' ? 0.4 : 0,
      impresos: [{ texto, en: [0, 0], cuerpo: 1.2, letra: 'codigo' }],
      aparte: [0, 3 + fila * 2, 0],
      turno: 0.6 - fila * 0.1,
    })),
    hilo('hilo-de-ultima', 'ultima', [CACHE.x - 6, 1.2, CACHE.z - 3], [HUECO.x + BYTES / 2, 0.4, HUECO.z], 3),
  ];
}

interface Comparacion {
  readonly pieza: 'mira-direccion' | 'mira-generacion';
  readonly z: number;
  readonly uno: string;
  readonly otro: string;
  readonly casan: boolean;
}

/** Las comparaciones que hace `energia` cuando le preguntan por la partícula que hay ahora en el hueco. */
export function comparaciones({ momento, conGeneracion }: Estado): readonly Comparacion[] {
  if (momento === 'libre') return [];
  const generacion = momento === 'vive-la-8' ? 2 : 1;
  return [
    { pieza: 'mira-direccion', z: COMPARAR.z, uno: '0x10', otro: '0x10', casan: true },
    ...(conGeneracion
      ? [
          {
            pieza: 'mira-generacion',
            z: COMPARAR.z + 7,
            uno: String(generacion),
            otro: '1',
            casan: generacion === 1,
          } as const,
        ]
      : []),
  ];
}

function mesa({ pieza, z, uno, otro, casan }: Comparacion): readonly Solido[] {
  const ficha = (lado: -1 | 1, texto: string): Solido => ({
    id: `${pieza}-${lado < 0 ? 'uno' : 'otro'}`,
    pieza,
    forma: 'caja',
    // Las que casan se tocan. Las que no, se quedan separadas y a distinta altura.
    en: [COMPARAR.x + lado * (casan ? 2.6 : 4), lado > 0 && !casan ? 1.8 : 0.65, z],
    mide: [5, 1, 3.4],
    material: casan ? 'papel' : 'dato',
    luz: casan ? 0 : 0.8,
    impresos: [{ texto, en: [0, 0], cuerpo: 1.5, letra: 'codigo' }],
    aparte: [lado * 2, 2, 0],
    turno: 0.3,
  });
  return [
    {
      id: pieza,
      pieza,
      forma: 'caja',
      en: [COMPARAR.x, 0, z],
      mide: [16, 0.6, 5],
      material: 'carton',
      impresos: [{ texto: casan ? 'iguales' : 'distintas', en: [-5.8, 1.8], cuerpo: 0.9 }],
      turno: 1,
    },
    ficha(-1, uno),
    ficha(1, otro),
  ];
}

function quienPregunta({ momento }: Estado): readonly Solido[] {
  if (momento === 'libre') return [];
  return [
    {
      id: 'p',
      pieza: 'p',
      forma: 'caja',
      en: [-22, 0, 14],
      mide: [9, 1, 4],
      material: 'papel',
      impresos: [{ texto: 'p = 0x10', en: [0, 0], cuerpo: 1.4, letra: 'codigo' }],
      aparte: [-3, 2, 0],
      turno: 0.5,
    },
    hilo('hilo-de-p', 'p', [-22, 1, 12], [HUECO.x - 4, 0.4, HUECO.z + 4], 3),
  ];
}

function contador({ momento, conGeneracion }: Estado): readonly Solido[] {
  if (!conGeneracion) return [];
  const nacidas = momento === 'vive-la-8' ? 2 : 1;
  return [
    {
      id: 'contador',
      pieza: 'contador',
      forma: 'cilindro',
      en: [-31, 0, -6],
      mide: [7, 1.2, 7],
      material: 'carton',
      turno: 0.8,
      aparte: [-4, 0, 0],
    },
    {
      id: 'contador-numero',
      pieza: 'contador',
      forma: 'cilindro',
      en: [-31, 1.25, -6],
      mide: [5, 0.4 * nacidas, 5],
      material: 'dato',
      luz: 0.6,
      impresos: [{ texto: String(nacidas), en: [0, 0], cuerpo: 2.6 }],
      turno: 0.7,
      aparte: [-4, 3, 0],
    },
  ];
}

const BANDEJA: Solido = {
  id: 'hueco',
  pieza: 'hueco',
  forma: 'vaso',
  en: [HUECO.x, 0, HUECO.z],
  mide: [BYTES + 1, 1.8, 7.6],
  pared: 0.4,
  material: 'carton',
  turno: 1,
};

const LETRERO: Solido = {
  id: 'direccion-del-hueco',
  pieza: 'hueco',
  forma: 'caja',
  en: [HUECO.x - 7, 0, HUECO.z + 5.6],
  mide: [9, 0.3, 2.6],
  material: 'papel',
  impresos: [{ texto: '0x10', en: [0, 0], cuerpo: 1.6, letra: 'codigo' }],
  turno: 1,
};

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.005,
  pose: { mira: [-3, 3, 4], distancia: 78, grados: -18, altura: 38 },
  solidos: [
    BANDEJA,
    LETRERO,
    ...PARTICULAS.flatMap((una) => particula(una, estado)),
    ...cache(estado),
    ...contador(estado),
    ...quienPregunta(estado),
    ...comparaciones(estado).flatMap(mesa),
  ],
});
