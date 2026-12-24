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
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { verTodo } from '#dominio/montaje/formas.ts';
import type { Hoja, Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: string | null;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: null, paso: null };

export const estadoDelPaso = ((recorrido, paso) => {
  const cual = suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  );
  return { recorrido: cual, paso: suNumero(pasosDe(lamina, cual), paso) };
}) satisfies EstadoDelPaso<Estado>;

/** Los niveles van del 0 al 5, y los aparatos, uno por nivel, del 0 al 3. */
export const NIVELES = 6;
export const APARATOS = 4;

/** Cuántos suelos hay ya puestos. En reposo, todos. */
export const puestos = ({ recorrido, paso }: Estado): number =>
  recorrido === 'lo-que-desaparece' && paso !== null
    ? Math.min(paso, NIVELES)
    : recorrido === 'el-operador-teclea' && paso === 0
      ? 2
      : NIVELES;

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
}

const PROCESOS: readonly Encima[] = Array.from({ length: 6 }, (_, cual) => ({
  id: `proceso-${cual}`,
  forma: 'cilindro',
  en: [-0.6 + (cual % 3) * 1.6, 0, -1.6 + Math.floor(cual / 3) * 2.2],
  mide: [0.9, 1.3, 0.9],
  material: 'resina',
  tono: 0.1,
}));

const RELOJ: readonly Encima[] = [
  {
    id: 'esfera-del-reloj',
    pieza: 'nivel-0/reloj',
    forma: 'cilindro',
    en: [-2.3, 0, -2.3],
    mide: [2, 0.4, 2],
    material: 'papel',
    tono: 0.4,
  },
  {
    id: 'minutero',
    pieza: 'nivel-0/reloj',
    en: [-2.3, 0.4, -2.62],
    mide: [0.16, 0.12, 0.72],
    material: 'laca',
  },
  {
    id: 'horario',
    pieza: 'nivel-0/reloj',
    en: [-1.96, 0.4, -2.3],
    mide: [0.52, 0.12, 0.16],
    material: 'laca',
  },
];

const SEGMENTOS: readonly Encima[] = ['a', 'b', 'c', 'd'].map((nombre, cual) => ({
  id: `segmento-${nombre}`,
  en: [-0.4 + (cual % 2) * 2.5, 0, -1.8 + Math.floor(cual / 2) * 2.6],
  mide: [2.1, 0.3, 2],
  material: 'cobre',
  tono: 0.35,
  impresos: [{ texto: nombre, en: [0, 0], cuerpo: 1.2, letra: 'codigo' }],
}));

/** Una consola pequeña para cada proceso, y el libro de las frases. */
const CONSOLAS: readonly Encima[] = [
  ...Array.from({ length: 3 }, (_, cual): readonly Encima[] => {
    const x = -0.9 + cual * 1.7;
    return [
      { id: `consola-${cual}`, en: [x, 0, 0.9], mide: [1.3, 0.6, 1.5], material: 'plastico', tono: -0.2 },
      {
        id: `papel-de-la-consola-${cual}`,
        en: [x, 0.6, 0.45],
        mide: [0.9, 0.7, 0.12],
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

const UNIDADES: readonly Encima[] = [false, true].flatMap((sale, cual): readonly Encima[] => [
  {
    id: `bandeja-${cual}`,
    en: [-0.5 + cual * 2.9, 0, -0.3],
    mide: [2.5, 0.35, 4],
    material: 'carton',
    tono: 0.1,
  },
  {
    id: `flecha-${cual}`,
    en: [-0.5 + cual * 2.9, 0.35, -0.3],
    mide: [2.1, 0.2, 2.7],
    material: sale ? 'oro' : 'cobre',
    hoja: flecha(sale),
  },
]);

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

const ENCIMA = [[...PROCESOS, ...RELOJ], SEGMENTOS, CONSOLAS, UNIDADES, PROGRAMAS, OPERADOR];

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

const MAQUINA: readonly Solido[] = [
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
  parte(1, 'tambor', 'tambor', [0, 0, 0], [3.1, 1.4, 3.1], 'oxido', 0, 'cilindro'),
  pedestal(2),
  parte(2, 'consola', 'consola', [0, 0, -0.5], [3, 0.8, 2], 'plastico', -0.35),
  parte(2, 'teclado', 'consola', [0, 0, 1], [2.8, 0.4, 1], 'plastico', 0.35),
  parte(2, 'papel-de-la-consola', 'consola', [0, 0.8, -0.5], [2.2, 0.6, 0.15], 'papel', 0.5),
  pedestal(3),
  // Detrás, la impresora y el trazador con su pluma. Delante, las tres perforadoras y las tres lectoras.
  parte(3, 'impresora', 'perifericos', [-0.75, 0, -1], [1.3, 1.4, 0.8], 'aluminio'),
  parte(3, 'trazador', 'perifericos', [0.75, 0, -1], [1.3, 1, 0.8], 'papel', 0.3),
  parte(3, 'pluma', 'perifericos', [0.95, 1, -1], [0.12, 0.15, 0.8], 'laca'),
  ...[-1, 0, 1].flatMap((sitio) => [
    parte(3, `perforadora-${sitio + 1}`, 'perifericos', [sitio, 0, 0], [0.8, 0.75, 0.7], 'plastico', 0.2),
    parte(3, `cinta-${sitio + 1}`, 'perifericos', [sitio, 0, 1], [0.9, 0.3, 0.9], 'oro', 0.1, 'cilindro'),
  ]),
];

/** Por dónde va el aviso cuando el operador teclea, y lo que se enciende con él. */
const TECLEA: readonly { readonly en: V3; readonly luces: readonly string[] }[] = [
  { en: [centroDe(2), pie(2) + 0.5, 1], luces: ['teclado'] },
  { en: [centroDe(2) - 2.6, alturaDe(2), -0.6], luces: ['papel-de-la-consola'] },
  { en: [centroDe(2) + 0.65, alturaDe(2) + 0.6, -2], luces: ['tapa-del-libro', 'hojas-del-libro'] },
  { en: [centroDe(1) + 2.75, alturaDe(1) + 0.3, 0.15], luces: ['segmento-d', 'tambor'] },
  { en: [centroDe(0) + 1, alturaDe(0) + 1.3, -1.6], luces: ['proceso-1', 'procesador'] },
  { en: [centroDe(2) + 0.8, alturaDe(2) + 0.6, 1.1], luces: ['consola-1', 'papel-de-la-consola-1'] },
];

const enElTeclado = ({ recorrido, paso }: Estado) =>
  recorrido === 'el-operador-teclea' && paso !== null ? TECLEA[paso] : undefined;

function solidosDe(estado: Estado): readonly Solido[] {
  const hay = puestos(estado);
  const teclea = enElTeclado(estado);
  const encendidos = new Set(teclea?.luces);
  const plantas = ENCIMA.flatMap((cosas, nivel): readonly Solido[] => {
    const alza = nivel < hay ? 0 : EN_EL_AIRE;
    return [suelo(nivel, alza), postes(nivel, alza), ...cosas.map(enSuEscalon(nivel, alza))];
  });
  const aviso: readonly Solido[] =
    teclea === undefined
      ? []
      : [{ id: 'aviso', forma: 'esfera', en: teclea.en, mide: [0.7, 0.7, 0.7], material: 'dato', luz: 1 }];
  return [
    ...[...MAQUINA, ...plantas].map((solido) =>
      encendidos.has(solido.id) ? { ...solido, luz: 0.9 } : solido,
    ),
    ...aviso,
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: -14, altura: 26 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
