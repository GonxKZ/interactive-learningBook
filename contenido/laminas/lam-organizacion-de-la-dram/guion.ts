/**
 * Por dónde se pasa al abrir la lámina de la DRAM: de la placa que se coge con la mano al condensador donde está un
 * bit. Las cámaras están en las unidades de cada nivel: milímetros, décimas de milímetro, micras y centésimas de
 * micra.
 */
import type { Guion, Parada, Trazado } from '#dominio/libro/recorrido.ts';
import { suma } from '#dominio/montaje/algebra.ts';
import type { Montaje, V3 } from '#dominio/montaje/montaje.ts';
import { estadoEn } from './casos.ts';
import type { Caso } from './casos.ts';
import { banco, dram, enReposo } from './solidos.ts';
import type { EstadoDeDram } from './solidos.ts';

const estado = enReposo();
const cerrada = dram(estado);
const abierta = dram({ ...estado, abre: 1, bit: 1 });

/** Un chip solo, con la tapa levantada y los de al lado asomando. Se mira más desde arriba, para leerlo. */
function elChip(ejemplar: string): Pick<Parada, 'pose' | 'poseEstrecha' | 'ancla'> {
  const tapa = cerrada.solidos.find(({ id }) => id === `capsula-${ejemplar}`);
  if (tapa === undefined) throw new RangeError(`No hay ningún chip «${ejemplar}»`);
  const [x, y, z] = suma(tapa.en, tapa.aparte ?? [0, 0, 0]);
  const mira: V3 = [x, y, z - 0.6];
  return {
    pose: { mira, distancia: 48, grados: -14, altura: 58 },
    poseEstrecha: { mira, distancia: 31, grados: -14, altura: 60 },
    ancla: [x - 1.6, y + 0.68, z + 1.8],
  };
}

const PARADAS = [
  {
    pieza: 'modulo',
    nivel: 0,
    pose: { mira: [0, 0, 1], distancia: 176, grados: -20, altura: 40 },
    poseEstrecha: { mira: [0, 0, 0], distancia: 252, grados: -56, altura: 42 },
    ancla: [-62, 1.3, -12],
    enLaEstampa: 'siempre',
  },
  {
    pieza: 'contacto',
    nivel: 0,
    pose: { mira: [17, 0, 8], distancia: 62, grados: -26, altura: 36 },
    ancla: [3, 1.35, 13],
    enLaEstampa: 'siempre',
  },
  {
    pieza: 'canal/datos',
    nivel: 0,
    pose: { mira: [16, 0, 5], distancia: 44, grados: -12, altura: 52 },
    ancla: [14.6, 1.35, 9.6],
    enLaEstampa: 'siempre',
  },
  {
    pieza: 'spd',
    nivel: 0,
    pose: { mira: [0, 0, 4], distancia: 40, grados: -20, altura: 46 },
    // En una página estrecha, desde más lejos no se lee lo que lleva escrito.
    poseEstrecha: { mira: [0.4, 0, 3.4], distancia: 23, grados: -20, altura: 50 },
    ancla: [0, 2.2, 3.6],
    suelta: {},
    enLaEstampa: 'a-lo-ancho',
  },
  {
    pieza: 'chip',
    nivel: 0,
    despiece: 0.2,
    pose: { mira: [4, 11, -3], distancia: 178, grados: -20, altura: 30 },
    poseEstrecha: { mira: [0, 11, 0], distancia: 296, grados: -56, altura: 34 },
    suelta: { banco: 0.9, 'patas-de-datos': 0.95 },
    ancla: [14.4, 27.5, -3.4],
    enLaEstampa: 'siempre',
    // De los ocho a la vez se ve cómo se abren. De uno, lo que lleva escrito.
    deUna: { primera: '4', mirada: elChip },
  },
  {
    pieza: 'patas-de-datos',
    nivel: 0,
    despiece: 0.4,
    pose: { mira: [16, 16, -5], distancia: 84, grados: -30, altura: 24 },
    ancla: [13.2, 20.62, -3.33],
    suelta: {},
  },
  {
    pieza: 'banco',
    nivel: 0,
    despiece: 0.6,
    pose: { mira: [15.6, 16.2, -5.2], distancia: 34, grados: -24, altura: 56 },
    ancla: [16.54, 15.6, -3.34],
    suelta: {},
  },
  {
    pieza: 'descodificador-de-filas',
    nivel: 1,
    pose: { mira: [-3.4, 0, 2.2], distancia: 11, grados: -34, altura: 34 },
    ancla: [-4.86, 0.18, 2.94],
  },
  // La de al lado de la que está abierta.
  { pieza: 'tesela', nivel: 1, ancla: [0.29, 0.13, 2.94] },
  {
    pieza: 'fila',
    nivel: 1,
    pose: { mira: [0.4, 0, 2.94], distancia: 9, grados: -30, altura: 34 },
    ancla: [-0.6, 0.14, 2.94],
  },
  {
    pieza: 'bufer-de-fila',
    nivel: 1,
    pose: { mira: [0.2, 0, 3.1], distancia: 5, grados: -22, altura: 36 },
    ancla: [-0.3, 0.16, 3.17],
  },
  {
    pieza: 'descodificador-de-columnas',
    nivel: 1,
    pose: { mira: [0.4, 0, 4.6], distancia: 6.4, grados: 24, altura: 42 },
    ancla: [-0.8, 0.176, 4.4],
  },
  {
    pieza: 'bufer-global',
    nivel: 1,
    pose: { mira: [0.2, 0, 14.4], distancia: 6, grados: -24, altura: 38 },
    ancla: [-0.4, 0.2, 14.86],
  },
  {
    pieza: 'amplificador',
    nivel: 2,
    // Los del borde de atrás: los de delante los tapa el búfer del nivel de fuera.
    pose: { mira: [0, 0, -20], distancia: 11, grados: -26, altura: 38 },
    ancla: [0.158, 0.42, -19.4],
  },
  {
    pieza: 'linea-de-bit',
    nivel: 3,
    pose: { mira: [2726, 3, 1785], distancia: 84, grados: -26, altura: 13 },
    ancla: [2724.75, 4.2, 1785],
  },
  {
    pieza: 'linea-de-palabra',
    nivel: 3,
    pose: { mira: [2726, -1, 1785], distancia: 74, grados: -14, altura: 10 },
    ancla: [2714.8, -3.9, 1785],
  },
  {
    pieza: 'transistor',
    nivel: 3,
    pose: { mira: [2730, -2, 1785], distancia: 54, grados: -16, altura: 12 },
    ancla: [2730, -0.7, 1785],
  },
  {
    pieza: 'condensador',
    nivel: 3,
    pose: { mira: [2728, 18, 1785], distancia: 150, grados: -23, altura: 20 },
    ancla: [2730, 30, 1785],
  },
] as const satisfies readonly Parada[];

type Nombre = (typeof PARADAS)[number]['pieza'];

const parada = (pieza: Nombre): Parada => {
  const hallada = PARADAS.find((una) => una.pieza === pieza);
  if (hallada === undefined) throw new Error(`No hay parada para «${pieza}»`);
  return hallada;
};

/** Desde dónde se ve cada paso de un caso. Lo que no está dibujado se cuenta mirando lo que tiene al lado. */
const MIRADAS: Readonly<Record<string, Nombre>> = {
  controlador: 'contacto',
  rango: 'modulo',
  'registro-de-fila': 'descodificador-de-filas',
  'contador-de-refresco': 'descodificador-de-filas',
  precarga: 'linea-de-bit',
  'fila-vecina': 'condensador',
  'linea-de-cache': 'canal/datos',
};
const RECORRIDOS: Readonly<Record<Caso, readonly string[]>> = {
  subir: [
    'condensador',
    'linea-de-bit',
    'amplificador',
    'bufer-de-fila',
    'descodificador-de-columnas',
    'patas-de-datos',
    'canal/datos',
    'linea-de-cache',
  ],
  'leer-con-el-banco-cerrado': [
    'precarga',
    'controlador',
    'registro-de-fila',
    'linea-de-palabra',
    'condensador',
    'linea-de-bit',
    'amplificador',
    'descodificador-de-columnas',
    'canal/datos',
    'condensador',
  ],
  'leer-de-la-fila-abierta': ['bufer-de-fila', 'descodificador-de-columnas', 'canal/datos'],
  'conflicto-de-fila': [
    'bufer-de-fila',
    'linea-de-palabra',
    'precarga',
    'registro-de-fila',
    'amplificador',
    'canal/datos',
  ],
  refrescar: [
    'condensador',
    'controlador',
    'contador-de-refresco',
    'linea-de-palabra',
    'amplificador',
    'rango',
  ],
  martillear: ['linea-de-palabra', 'fila', 'fila-vecina', 'condensador', 'amplificador'],
};

/** La placa solo cambia cuando un dato sale por las patas de un chip. Se guarda hecha una por cada manera de estar. */
const placas = new Map<string, Montaje>();
function placaCon({ abre, chips = [] }: EstadoDeDram): Montaje {
  if (!chips.includes(1)) return abre > 0 ? abierta : cerrada;
  const cual = chips.join('');
  const hecha = placas.get(cual) ?? dram({ ...estado, abre: 1, bit: 1, chips });
  placas.set(cual, hecha);
  return hecha;
}

/** De un paso a otro se rehacen los niveles de dentro, que son los que cambian casi siempre. */
function conEstado(suyo: EstadoDeDram): Montaje {
  const fuera = placaCon(suyo);
  return fuera.dentro === undefined ? fuera : { ...fuera, dentro: { ...fuera.dentro, montaje: banco(suyo) } };
}

function trazado(caso: Caso): Trazado {
  const hechos = new Map<number, Montaje>();
  const miradas = new Map<string, Nombre>(PARADAS.map(({ pieza }) => [pieza, pieza]));
  return {
    paradas: RECORRIDOS[caso].map((pieza) => {
      const suya = miradas.get(pieza);
      if (suya !== undefined) return parada(suya);
      const { ancla: _, ...sinRotulo } = parada(MIRADAS[pieza] ?? 'modulo');
      return { ...sinRotulo, pieza };
    }),
    montajeEn: (avance) => {
      if (!Number.isInteger(avance)) return conEstado(estadoEn(caso, avance));
      const hecho = hechos.get(avance) ?? conEstado(estadoEn(caso, avance));
      hechos.set(avance, hecho);
      return hecho;
    },
  };
}

/** La fila se abre al llegar a ella y sigue abierta hasta el final. */
const AL_ABRIR = PARADAS.findIndex(({ pieza }) => pieza === 'fila') - 0.5;

export const guion: Guion = {
  reposo: {
    ancho: { mira: [0, 0, 1], distancia: 164, grados: -17, altura: 47 },
    estrecho: { mira: [0, 0, 0], distancia: 262, grados: -56, altura: 48 },
  },
  paradas: PARADAS,
  montajeEn: (avance) => (avance < AL_ABRIR ? cerrada : abierta),
  casos: {
    subir: trazado('subir'),
    'leer-con-el-banco-cerrado': trazado('leer-con-el-banco-cerrado'),
    'leer-de-la-fila-abierta': trazado('leer-de-la-fila-abierta'),
    'conflicto-de-fila': trazado('conflicto-de-fila'),
    refrescar: trazado('refrescar'),
    martillear: trazado('martillear'),
  },
};
