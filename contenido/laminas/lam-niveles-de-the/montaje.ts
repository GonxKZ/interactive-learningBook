/**
 * Una escalera de seis suelos encima de la máquina.
 *
 * Los aparatos están en fila, cada uno más alto que el anterior. El suelo de cada nivel tapa el suyo, y los que tapan los
 * niveles de más arriba lo atraviesan por una ventana y se siguen viendo. Encima, en el escalón que queda libre, está lo
 * que hay en lugar del aparato: procesos, segmentos, consolas, entradas y salidas.
 *
 * Al contar lo que desaparece, los suelos empiezan levantados y bajan de uno en uno.
 *
 * Una unidad es un centímetro de papel. La altura de los niveles no dice nada de lo que ocupaban.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { cartela, pasosDe, verTodo } from '#dominio/montaje/formas.ts';
import type { Hoja, Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos suelos hay puestos, de abajo arriba. Los demás están en el aire, y se ve lo que tapan. */
  readonly suelos: number;
  /** Por dónde va el aviso. */
  readonly aviso?: keyof typeof SITIOS;
  readonly luces?: readonly string[];
  /** El proceso que tiene el procesador. Sube un poco. */
  readonly corre?: number;
  /** Los cuartos de hora que ha andado el reloj. */
  readonly cuartos?: number;
  /** El segmento «c» no está en la memoria. */
  readonly enElTambor?: boolean;
  /** El tambor no funciona. */
  readonly averiado?: boolean;
  /** Los segmentos que se usan. Son cuatro, y sin tambor solo caben dos. */
  readonly segmentos?: number;
  /** A la primera perforadora se le ha acabado la cinta. */
  readonly sinCinta?: boolean;
  /** Los papeles que crecen porque alguien está escribiendo en ellos. */
  readonly escribe?: readonly string[];
  /** Las letras que esperan en cada bandeja del nivel 3. Caben cuatro. */
  readonly entran?: number;
  readonly salen?: number;
  /** El nivel encima del que están los procesos de prueba. */
  readonly prueban?: number;
}

/** Los niveles van del 0 al 5, y los aparatos, uno por nivel, del 0 al 3. */
export const NIVELES = 6;
export const APARATOS = 4;
/** Las letras que caben en cada bandeja del nivel 3. */
export const CABEN = 4;

export const REPOSO: Estado = { suelos: NIVELES };
const TODO = NIVELES;
export const estadoDelPaso = pasosDe<Estado>({
  'lo-que-desaparece': [0, 1, 2, 3, 4, 5].map((suelos) => ({ suelos })),
  'el-operador-teclea': [
    { suelos: 2, aviso: 'teclado', luces: ['teclado'] },
    { suelos: TODO, aviso: 'interprete', luces: ['papel-de-la-consola'] },
    { suelos: TODO, aviso: 'libro', luces: ['tapa-del-libro', 'hojas-del-libro'] },
    { suelos: TODO, aviso: 'segmento-d', luces: ['segmento-d', 'tambor'] },
    { suelos: TODO, aviso: 'proceso-1', luces: ['proceso-1', 'procesador'], corre: 1 },
    { suelos: TODO, aviso: 'consola-1', luces: ['consola-1'], escribe: ['papel-de-la-consola-1'] },
  ],
  'salta-el-reloj': [
    { suelos: TODO, corre: 1 },
    { suelos: TODO, corre: 1, cuartos: 1, luces: ['esfera-del-reloj'] },
    { suelos: TODO, corre: 4, cuartos: 1 },
    { suelos: TODO, corre: 4, cuartos: 1, aviso: 'programa-1', luces: ['programa-1'] },
  ],
  'falta-un-segmento': [
    { suelos: TODO, enElTambor: true, corre: 1, aviso: 'programa-0', luces: ['programa-0'] },
    { suelos: TODO, enElTambor: true, corre: 1, aviso: 'segmento-c', luces: ['sitio-de-c'] },
    { suelos: 1, enElTambor: true, aviso: 'tambor', luces: ['tambor'] },
    { suelos: TODO, enElTambor: true, corre: 4 },
    { suelos: TODO, corre: 4, aviso: 'segmento-c', luces: ['segmento-c'] },
    { suelos: TODO, corre: 1, aviso: 'programa-0', luces: ['programa-0'] },
  ],
  'se-acaba-la-cinta': [
    { suelos: 3, sinCinta: true, luces: ['perforadora-0'] },
    { suelos: TODO, sinCinta: true, salen: CABEN, aviso: 'salida', luces: ['bandeja-1'] },
    {
      suelos: TODO,
      sinCinta: true,
      salen: CABEN,
      aviso: 'consola-2',
      luces: ['consola-2'],
      escribe: ['papel-de-la-consola-2'],
    },
    {
      suelos: 2,
      sinCinta: true,
      salen: CABEN,
      aviso: 'teclado',
      luces: ['papel-de-la-consola'],
      escribe: ['papel-de-la-consola'],
    },
    { suelos: TODO, aviso: 'operador', luces: ['cabeza-del-operador', 'cuerpo-del-operador'] },
    { suelos: TODO, salen: 1 },
  ],
  'la-lectora-se-adelanta': [
    { suelos: TODO, corre: 4, entran: 3 },
    { suelos: TODO, corre: 4, entran: CABEN },
    { suelos: TODO, corre: 1, entran: 1, aviso: 'programa-0', luces: ['programa-0'] },
    { suelos: TODO, corre: 4, entran: 0 },
  ],
  'dos-conversaciones': [
    { suelos: TODO, luces: ['consola-0'], escribe: ['papel-de-la-consola-0'] },
    { suelos: TODO, aviso: 'consola-2', luces: ['consola-0'], escribe: ['papel-de-la-consola-0'] },
    { suelos: TODO, aviso: 'consola-2', luces: ['consola-2'], escribe: ['papel-de-la-consola-2'] },
  ],
  'se-estropea-el-tambor': [
    { suelos: 1, averiado: true },
    { suelos: 2, averiado: true, segmentos: 2, luces: ['segmento-a', 'segmento-b'] },
    { suelos: 4, averiado: true, segmentos: 2, salen: 3, prueban: 3, aviso: 'salida', luces: ['bandeja-1'] },
  ],
  'probar-de-abajo-arriba': [
    { suelos: 1, prueban: 0 },
    { suelos: 2, prueban: 1 },
    { suelos: 2, prueban: 1, cuartos: 2, luces: ['esfera-del-reloj'] },
    { suelos: 3, prueban: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;

const TRAMO = 8;
const FONDO = 8;
const PISO = 2;
const GROSOR = 0.4;
const SUELO = 0.6;
/** Lo que se levanta un suelo que todavía no se ha puesto. */
const EN_EL_AIRE = 5;

const IZQUIERDA = (-NIVELES * TRAMO) / 2;
/** El centro del escalón de cada nivel. */
const centroDe = (nivel: number): number => IZQUIERDA + TRAMO * (nivel + 0.5);
/** La cara de arriba del suelo de un nivel, ya puesto. La máquina es el −1. */
export const alturaDe = (nivel: number): number => SUELO + (nivel + 1) * PISO;

const cuadro = (ancho: number, fondo: number, x = 0): readonly (readonly [number, number])[] => [
  [x - ancho / 2, -fondo / 2],
  [x + ancho / 2, -fondo / 2],
  [x + ancho / 2, fondo / 2],
  [x - ancho / 2, fondo / 2],
];

/** Cómo se aparta y cuándo lo que es de un nivel. */
const alDesmontar = (nivel: number, mas = 0): Pick<Solido, 'aparte' | 'turno'> => ({
  aparte: [0, 9 + 2.6 * nivel + mas, 0],
  turno: 0.2 + nivel * 0.1,
});

/** Un suelo va desde su escalón hasta el final, con una ventana para cada aparato que todavía no tapa. */
function suelo(nivel: number, alza: number): Solido {
  const ancho = (NIVELES - nivel) * TRAMO;
  const x = IZQUIERDA + nivel * TRAMO + ancho / 2;
  const hoja: Hoja = {
    contorno: cuadro(ancho - 0.1, FONDO),
    huecos: Array.from({ length: Math.max(0, APARATOS - 1 - nivel) }, (_, lugar) =>
      cuadro(3.6, 3.6, centroDe(nivel + 1 + lugar) - x),
    ),
    impresos: [
      {
        texto: String(nivel),
        en: [centroDe(nivel) - x - 2.4, 2.7],
        cuerpo: 2.2,
        letra: 'interfaz',
        tinta: 'acento',
      },
    ],
  };
  return {
    id: `suelo-${nivel}`,
    pieza: `nivel-${nivel}`,
    forma: 'hoja',
    en: [x, alturaDe(nivel) - GROSOR + alza, 0],
    hoja,
    grosor: GROSOR,
    material: 'papel',
    tono: nivel % 2 === 0 ? 0.15 : -0.05,
    ...alDesmontar(nivel),
  };
}

/** Los cuatro postes que aguantan un suelo, a los dos extremos. */
const postes = (nivel: number, alza: number): Solido => ({
  id: `postes-${nivel}`,
  pieza: `nivel-${nivel}`,
  forma: 'cilindro',
  en: [IZQUIERDA + nivel * TRAMO + 0.5, alturaDe(nivel - 1) + alza, 0.5 - FONDO / 2],
  mide: [0.5, PISO - GROSOR, 0.5],
  material: 'carton',
  tono: -0.2,
  copias: { cuantas: [2, 1, 2], paso: [(NIVELES - nivel) * TRAMO - 1, 0, FONDO - 1] },
  ...alDesmontar(nivel),
});

/** Algo macizo encima de un suelo, contado desde el centro de su escalón. */
interface Encima {
  readonly id: string;
  readonly pieza?: string;
  readonly forma?: 'caja' | 'cilindro' | 'esfera';
  readonly en: V3;
  readonly mide: V3;
  readonly material: Material;
  readonly tono?: number;
  readonly impresos?: readonly Impreso[];
  readonly hoja?: Hoja;
  readonly giro?: V3;
}

/** Seis procesos. El que tiene el procesador sube. */
const procesos = (corre: number | undefined): readonly Encima[] =>
  Array.from({ length: 6 }, (_, cual) => ({
    id: `proceso-${cual}`,
    forma: 'cilindro',
    en: [-0.6 + (cual % 3) * 1.6, cual === corre ? 0.9 : 0, -1.6 + Math.floor(cual / 3) * 2.2],
    mide: [0.9, 1.3, 0.9],
    material: 'resina',
    tono: 0.1,
  }));

/** El reloj, a las tres. Cada cuarto de hora son noventa grados de la aguja larga. */
function reloj(cuartos: number): readonly Encima[] {
  const [x, z] = [-2.3, -2.3];
  const aguja = (id: string, largo: number, grados: number): Encima => {
    const angulo = (grados * Math.PI) / 180;
    return {
      id,
      pieza: 'nivel-0/reloj',
      en: [x + (largo / 2) * Math.sin(angulo), 0.4, z - (largo / 2) * Math.cos(angulo)],
      mide: [0.16, 0.12, largo],
      giro: [0, -grados, 0],
      material: 'laca',
    };
  };
  return [
    {
      id: 'esfera-del-reloj',
      pieza: 'nivel-0/reloj',
      forma: 'cilindro',
      en: [x, 0, z],
      mide: [2, 0.4, 2],
      material: 'papel',
      tono: 0.4,
    },
    aguja('minutero', 0.78, 90 * cuartos),
    aguja('horario', 0.56, 90 + 7.5 * cuartos),
  ];
}

/** Un segmento, con su nombre. */
const SEGMENTO = { mide: [2.1, 0.3, 2], material: 'cobre', tono: 0.35 } as const;
const suNombre = (nombre: string): readonly Impreso[] => [
  { texto: nombre, en: [0, 0], cuerpo: 1.2, letra: 'codigo' },
];
/** Los segmentos que están en la memoria. El que falta deja su sitio. */
const segmentos = ({ enElTambor = false, segmentos: cuantos = 4 }: Estado): readonly Encima[] =>
  ['a', 'b', 'c', 'd'].slice(0, cuantos).map((nombre, cual): Encima => {
    const en: V3 = [-0.4 + (cual % 2) * 2.5, 0, -1.8 + Math.floor(cual / 2) * 2.6];
    const impresos = suNombre(nombre);
    return enElTambor && nombre === 'c'
      ? { id: 'sitio-de-c', en, mide: [2.1, 0.05, 2], material: 'carton', impresos }
      : { ...SEGMENTO, id: `segmento-${nombre}`, en, impresos };
  });

/** Una consola pequeña para cada proceso, y el libro de las frases. El papel sube cuando se escribe. */
const consolas = (escribe: readonly string[]): readonly Encima[] => [
  ...Array.from({ length: 3 }, (_, cual): readonly Encima[] => {
    const x = -0.9 + cual * 1.7;
    return [
      {
        id: `consola-${cual}`,
        pieza: 'nivel-2/consolas',
        en: [x, 0, 0.9],
        mide: [1.3, 0.6, 1.5],
        material: 'plastico',
        tono: -0.2,
      },
      {
        id: `papel-de-la-consola-${cual}`,
        pieza: 'nivel-2/consolas',
        en: [x, 0.6, 0.45],
        mide: [0.9, escribe.includes(`papel-de-la-consola-${cual}`) ? 1.8 : 0.7, 0.12],
        material: 'papel',
        tono: 0.5,
      },
    ];
  }).flat(),
  {
    id: 'tapa-del-libro',
    pieza: 'nivel-2/vocabulario',
    en: [0.6, 0, -2],
    mide: [2.4, 0.2, 1.8],
    material: 'laca',
    tono: 0.1,
  },
  {
    id: 'hojas-del-libro',
    pieza: 'nivel-2/vocabulario',
    en: [0.65, 0.2, -2],
    mide: [2.2, 0.4, 1.6],
    material: 'papel',
    tono: 0.4,
  },
];

/** Una flecha recortada, hacia quien mira o hacia el fondo. */
function flecha(haciaFuera: boolean): Hoja {
  const signo = haciaFuera ? 1 : -1;
  const punta: readonly (readonly [number, number])[] = [
    [-0.45, -1.3],
    [0.45, -1.3],
    [0.45, 0.2],
    [1.05, 0.2],
    [0, 1.4],
    [-1.05, 0.2],
    [-0.45, 0.2],
  ];
  // Media vuelta, para que el contorno siga en el mismo sentido.
  return { contorno: punta.map(([x, z]) => [x * signo, z * signo] as const) };
}

/** Una bandeja para lo que entra y otra para lo que sale, con las letras que están esperando. */
const unidades = ({ entran = 2, salen = 2 }: Estado): readonly Encima[] =>
  [
    { pieza: 'nivel-3/entrada', sale: false, letras: entran },
    { pieza: 'nivel-3/salida', sale: true, letras: salen },
  ].flatMap(({ pieza, sale, letras }, cual): readonly Encima[] => {
    const x = -0.5 + cual * 2.9;
    return [
      { id: `bandeja-${cual}`, pieza, en: [x, 0, 0], mide: [2.6, 0.35, 4.8], material: 'carton', tono: 0.1 },
      {
        id: `flecha-${cual}`,
        pieza,
        en: [x, 0.35, -0.85],
        mide: [2.1, 0.2, 2.7],
        material: sale ? 'oro' : 'cobre',
        hoja: flecha(sale),
      },
      ...Array.from({ length: letras }, (_, sitio): Encima => ({
        id: `letra-${cual}-${sitio}`,
        pieza,
        en: [x + (sitio - (CABEN - 1) / 2) * 0.6, 0.35, 1.6],
        mide: [0.48, 0.5, 1],
        material: 'papel',
        tono: 0.4,
      })),
    ];
  });

/** Dos programas que no saben nada el uno del otro. */
const PROGRAMAS: readonly Encima[] = [-0.7, 2.3].map((x, cual) => ({
  id: `programa-${cual}`,
  en: [x, 0, -0.2],
  mide: [2.8, 0.3, 4.6],
  material: 'papel',
  tono: 0.5,
  impresos: ['lee', 'calcula', 'escribe'].map((texto, linea) => ({
    texto,
    en: [0, -1.3 + linea * 1.3] as const,
    cuerpo: 0.62,
    letra: 'codigo' as const,
  })),
}));

const OPERADOR: readonly Encima[] = [
  {
    id: 'peana-del-operador',
    forma: 'cilindro',
    en: [0.6, 0, 0],
    mide: [2.6, 0.4, 2.6],
    material: 'laca',
    tono: -0.1,
  },
  {
    id: 'cuerpo-del-operador',
    forma: 'cilindro',
    en: [0.6, 0.4, 0],
    mide: [1.4, 1.9, 1.4],
    material: 'laca',
  },
  {
    id: 'cabeza-del-operador',
    forma: 'esfera',
    en: [0.6, 2.2, 0],
    mide: [1.5, 1.5, 1.5],
    material: 'laca',
    tono: 0.15,
  },
];

/** Los procesos de prueba, en el borde de delante del último suelo que se ha puesto. */
const DE_PRUEBA: readonly Encima[] = [0, 1, 2].map((cual) => ({
  id: `prueba-${cual}`,
  forma: 'cilindro',
  en: [-1.2 + cual * 1.7, 0, 3],
  mide: [0.8, 1, 0.8],
  material: 'oro',
}));

/** Lo que hay encima de cada suelo, del 0 al 5. */
const encimaDeCada = (estado: Estado): readonly (readonly Encima[])[] =>
  [
    [...procesos(estado.corre), ...reloj(estado.cuartos ?? 0)],
    segmentos(estado),
    consolas(estado.escribe ?? []),
    unidades(estado),
    PROGRAMAS,
    OPERADOR,
  ].map((cosas, nivel) => (nivel === estado.prueban ? [...cosas, ...DE_PRUEBA] : cosas));

/** Lo pone en el escalón de su nivel. */
const enSuEscalon =
  (nivel: number, alza: number) =>
  ({ hoja, forma = 'caja', mide, en: [x, y, z], pieza, ...una }: Encima): Solido => {
    const suyo = {
      ...una,
      pieza: pieza ?? `nivel-${nivel}`,
      en: [centroDe(nivel) + x, alturaDe(nivel) + alza + y, z] as const,
      ...alDesmontar(nivel, 0.5),
    };
    return hoja === undefined ? { ...suyo, forma, mide } : { ...suyo, forma: 'hoja', hoja, grosor: mide[1] };
  };

/** La cara sobre la que está cada aparato: el suelo del nivel anterior al que lo tapa. */
const pie = (aparato: number): number => alturaDe(aparato - 1);

/** Una parte de un aparato, contada desde el centro de su sitio. */
const parte = (
  aparato: number,
  id: string,
  pieza: string,
  [x, y, z]: V3,
  mide: V3,
  material: Material,
  tono = 0,
  forma: 'caja' | 'cilindro' = 'caja',
): Solido => ({
  id,
  pieza: `maquina/${pieza}`,
  forma,
  en: [centroDe(aparato) + x, pie(aparato) + y, z],
  mide,
  material,
  tono,
  turno: 0,
});

/** Lo que lleva a un aparato hasta su altura, desde la máquina. */
const pedestal = (aparato: number): Solido => ({
  id: `pedestal-${aparato}`,
  pieza: 'maquina',
  forma: 'caja',
  en: [centroDe(aparato), SUELO, 0],
  mide: [3, pie(aparato) - SUELO, 3],
  material: 'estaño',
  tono: -0.25,
  turno: 0,
});

/** Un letrero de pie encima de un aparato que no va. Solo se pone si el suelo de encima está levantado. */
const letrero = (id: string, pieza: string, en: V3, texto: string): readonly Solido[] =>
  cartela(
    id,
    `maquina/${pieza}`,
    en,
    { renglones: [texto], cuerpo: 0.8, alza: 0.3, grosor: 0.12 },
    { luz: 0.4 },
  );

const maquina = ({
  suelos,
  averiado = false,
  enElTambor = false,
  sinCinta = false,
  escribe = [],
}: Estado): readonly Solido[] => [
  {
    id: 'maquina',
    pieza: 'maquina',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [NIVELES * TRAMO + 1.4, SUELO, FONDO + 1.4],
    material: 'estaño',
    tono: -0.4,
    turno: 0,
    impresos: [{ texto: 'X8', en: [IZQUIERDA + 1.6, 3.7], cuerpo: 1.3, letra: 'codigo', tinta: 'claro' }],
  },
  parte(0, 'procesador', 'procesador', [0, 0, 0], [3.4, 1.2, 3.4], 'silicio'),
  pedestal(1),
  parte(1, 'tambor', 'tambor', [0, 0, 0], [3.1, 1.4, 3.1], 'oxido', averiado ? -0.75 : 0, 'cilindro'),
  // Un segmento que no está en la memoria. Es del nivel 1, que es quien sabe que está aquí.
  ...(enElTambor
    ? [
        {
          ...SEGMENTO,
          id: 'segmento-c',
          pieza: 'nivel-1',
          forma: 'caja',
          en: [centroDe(1), pie(1) + 1.25, 0],
          impresos: suNombre('c'),
          turno: 0,
        } as const,
      ]
    : []),
  ...(averiado && suelos <= 1 ? letrero('averia', 'tambor', [centroDe(1), pie(1) + 1.4, 0], 'averiado') : []),
  pedestal(2),
  parte(2, 'consola', 'consola', [0, 0, -0.5], [3, 0.8, 2], 'plastico', -0.35),
  parte(2, 'teclado', 'consola', [0, 0, 1], [2.8, 0.4, 1], 'plastico', 0.35),
  parte(
    2,
    'papel-de-la-consola',
    'consola',
    [0, 0.8, -0.5],
    [2.2, escribe.includes('papel-de-la-consola') ? 1.9 : 0.6, 0.15],
    'papel',
    0.5,
  ),
  pedestal(3),
  // Detrás, la impresora y el trazador con su pluma. Delante, las tres perforadoras y las tres lectoras.
  parte(3, 'impresora', 'perifericos', [-0.75, 0, -1], [1.3, 1.4, 0.8], 'aluminio'),
  parte(3, 'trazador', 'perifericos', [0.75, 0, -1], [1.3, 1, 0.8], 'papel', 0.3),
  parte(3, 'pluma', 'perifericos', [0.95, 1, -1], [0.12, 0.15, 0.8], 'laca'),
  ...[-1, 0, 1].flatMap((sitio) => [
    parte(3, `perforadora-${sitio + 1}`, 'perifericos', [sitio, 0, 0], [0.8, 0.75, 0.7], 'plastico', 0.2),
    parte(3, `cinta-${sitio + 1}`, 'perifericos', [sitio, 0, 1], [0.9, 0.3, 0.9], 'oro', 0.1, 'cilindro'),
  ]),
  ...(sinCinta && suelos <= 3
    ? letrero('sin-cinta', 'perifericos', [centroDe(3) - 1, pie(3) + 0.75, 0], 'sin cinta')
    : []),
];

/** Los sitios por los que pasa un aviso. */
const SITIOS = {
  teclado: [centroDe(2), pie(2) + 0.5, 1],
  interprete: [centroDe(2) - 2.6, alturaDe(2), -0.6],
  libro: [centroDe(2) + 0.65, alturaDe(2) + 0.6, -2],
  'consola-1': [centroDe(2) + 0.8, alturaDe(2) + 0.6, 1.1],
  'consola-2': [centroDe(2) + 2.5, alturaDe(2) + 0.6, 1.1],
  'segmento-c': [centroDe(1) + 0.3, alturaDe(1) + 0.3, 0.15],
  'segmento-d': [centroDe(1) + 2.75, alturaDe(1) + 0.3, 0.15],
  tambor: [centroDe(1) + 0.75, pie(1) + 1.55, 0.6],
  'proceso-1': [centroDe(0) + 1, alturaDe(0) + 2.2, -1.6],
  salida: [centroDe(3) + 2.4, alturaDe(3) + 0.55, -0.4],
  'programa-0': [centroDe(4) - 1.6, alturaDe(4) + 0.3, 1.5],
  'programa-1': [centroDe(4) + 1.4, alturaDe(4) + 0.3, 1.5],
  operador: [centroDe(5) + 0.6, alturaDe(5) + 3.8, 0],
} as const satisfies Readonly<Record<string, V3>>;

function solidosDe(estado: Estado): readonly Solido[] {
  const { suelos, corre, luces = [], aviso } = estado;
  const encendidos = new Set([...luces, ...(corre === undefined ? [] : [`proceso-${corre}`, 'procesador'])]);
  const plantas = encimaDeCada(estado).flatMap((cosas, nivel): readonly Solido[] => {
    const alza = nivel < suelos ? 0 : EN_EL_AIRE;
    return [suelo(nivel, alza), postes(nivel, alza), ...cosas.map(enSuEscalon(nivel, alza))];
  });
  return [
    ...[...maquina(estado), ...plantas].map((solido) =>
      encendidos.has(solido.id) ? { ...solido, luz: 0.9 } : solido,
    ),
    ...(aviso === undefined
      ? []
      : [
          {
            id: 'aviso',
            forma: 'esfera',
            en: SITIOS[aviso],
            mide: [0.7, 0.7, 0.7],
            material: 'dato',
            luz: 1,
          } as const,
        ]),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: -14, altura: 26 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
