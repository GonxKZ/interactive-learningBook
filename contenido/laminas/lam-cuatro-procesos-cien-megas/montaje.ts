/**
 * Cuatro procesos alrededor de una misma tabla, y detrás las cuentas del padre.
 *
 * La memoria física es de silicio, con sus 25 600 marcos. Los procesos, sus tablas de páginas y las cuentas no
 * tienen cuerpo y son de papel. De cada proceso sale un hilo que va a la tabla. Cuando uno muere desaparece con
 * su hilo, los marcos se quedan donde estaban y las columnas cambian de altura.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos procesos siguen vivos, contando al padre. */
  readonly vivos: 1 | 2 | 3 | 4;
}

export const INICIAL: Estado = { vivos: 4 };

interface Cuentas {
  readonly residente: number;
  readonly proporcional: number;
  readonly unica: number;
  readonly grupo: number;
}

/** En kB. Es la salida de `medir-la-memoria/morir-uno-a-uno`. */
export const CUENTAS_DEL_PADRE: Readonly<Record<Estado['vivos'], Cuentas>> = {
  4: { residente: 104_480, proporcional: 25_670, unica: 48, grupo: 109_592 },
  3: { residente: 104_480, proporcional: 34_209, unica: 52, grupo: 109_560 },
  2: { residente: 104_480, proporcional: 51_286, unica: 52, grupo: 109_272 },
  1: { residente: 104_480, proporcional: 102_518, unica: 102_516, grupo: 108_980 },
};

/** Un centímetro de columna son 10 MiB. */
export const KB_POR_UNIDAD = 10_240;

const escrito = (texto: string, cuerpo: number, z = 0): Impreso => ({ texto, en: [0, z], cuerpo });

/** Las entradas, los hilos y los marcos se levantan a la vez y lo mismo: el hilo los une. */
const ENLAZADO = { aparte: [0, 1.6, 0], turno: 0.1 } satisfies Pick<Solido, 'aparte' | 'turno'>;

const LADO = 160;
const PASO = 0.1;
const GRUESO_DE_LA_PLACA = 0.4;
/** El marco que se enseña aparte: el de la esquina que mira al lector. */
const EL_DE_FUERA: V3 = [LADO - 1, 0, LADO - 1];
const PRIMERO = -((LADO - 1) * PASO) / 2;

const MEMORIA: readonly Solido[] = [
  {
    id: 'placa',
    pieza: 'tabla',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [LADO * PASO + 0.8, GRUESO_DE_LA_PLACA, LADO * PASO + 0.8],
    material: 'silicio',
    tono: -0.3,
    turno: 0,
  },
  {
    id: 'marcos',
    pieza: 'tabla',
    forma: 'caja',
    en: [PRIMERO, GRUESO_DE_LA_PLACA, PRIMERO],
    mide: [0.08, 0.1, 0.08],
    material: 'silicio',
    tono: 0.3,
    luz: 0.35,
    copias: { cuantas: [LADO, 1, LADO], paso: [PASO, 0, PASO], menos: EL_DE_FUERA },
    ...ENLAZADO,
  },
  {
    id: 'marco-de-fuera',
    pieza: 'tabla/marco',
    forma: 'caja',
    en: [-PRIMERO, GRUESO_DE_LA_PLACA, -PRIMERO],
    mide: [0.08, 0.1, 0.08],
    material: 'silicio',
    tono: 0.3,
    luz: 1,
    aparte: [0.6, 3.4, 0.6],
    turno: 0.5,
  },
];

interface Puesto {
  readonly id: string;
  readonly rotulo: string;
  readonly en: V3;
  /** Hacia dónde queda la tabla: 1 a la derecha, −1 a la izquierda. */
  readonly mirando: 1 | -1;
  /** Hasta cuántos vivos sigue estando. */
  readonly vive: number;
}

const PUESTOS: readonly Puesto[] = [
  { id: 'padre', rotulo: 'padre', en: [-16, 0, -4.6], mirando: 1, vive: 1 },
  { id: 'hijo-3', rotulo: 'hijo 3', en: [-16, 0, 4.6], mirando: 1, vive: 2 },
  { id: 'hijo-2', rotulo: 'hijo 2', en: [16, 0, -4.6], mirando: -1, vive: 3 },
  { id: 'hijo-1', rotulo: 'hijo 1', en: [16, 0, 4.6], mirando: -1, vive: 4 },
];

const FICHA = 0.15;

function proceso({ id, rotulo, en: [x, y, z], mirando }: Puesto): readonly Solido[] {
  return [
    {
      id: `${id}-ficha`,
      pieza: id,
      forma: 'caja',
      en: [x, y, z],
      mide: [9, FICHA, 7.4],
      material: 'carton',
      tono: 0.3,
      impresos: [escrito(rotulo, 1.1, 2.9)],
    },
    {
      id: `${id}-tablas`,
      pieza: `${id}/entradas`,
      forma: 'caja',
      en: [x + mirando * 1.6 - 1.8, y + FICHA, z - 2.6],
      mide: [0.32, 0.05, 0.7],
      material: 'papel',
      tono: 0.2,
      copias: { cuantas: [10, 1, 5], paso: [0.4, 0, 0.9] },
      ...ENLAZADO,
    },
    {
      id: `${id}-propias`,
      pieza: `${id}/propias`,
      forma: 'caja',
      en: [x - mirando * 2.6 - 0.45, y + FICHA, z - 2.4],
      mide: [0.36, 0.3, 0.36],
      material: 'silicio',
      tono: 0.3,
      luz: 0.9,
      copias: { cuantas: [3, 1, 4], paso: [0.45, 0, 0.45] },
      aparte: [0, 3, 0],
      turno: 0.4,
    },
    {
      id: `${id}-hilo`,
      pieza: `${id}/entradas`,
      forma: 'hilo',
      en: [x + mirando * 3.6, y + FICHA, z - 0.6],
      hasta: [-mirando * 7.9, GRUESO_DE_LA_PLACA + 0.1, z * 0.75],
      radio: 0.07,
      arco: 2,
      material: 'papel',
      tono: -0.5,
      ...ENLAZADO,
    },
  ];
}

/** Se calculan una vez: el motor reconoce el mismo objeto y no lo vuelve a tocar. */
const POR_PROCESO = PUESTOS.map((puesto) => ({ vive: puesto.vive, solidos: proceso(puesto) }));

const COLUMNAS = [
  { cual: 'residente', rotulo: 'residente', x: -7.5, tono: 0 },
  { cual: 'proporcional', rotulo: 'proporcional', x: -2.5, tono: 0.3 },
  { cual: 'unica', rotulo: 'única', x: 2.5, tono: 0.6 },
  { cual: 'grupo', rotulo: 'el grupo', x: 7.5, tono: -0.4 },
] as const;
const DETRAS = -14;

const PEANA: Solido = {
  id: 'peana',
  pieza: 'cuentas',
  forma: 'caja',
  en: [0, 0, DETRAS + 0.9],
  mide: [21, 0.3, 5],
  material: 'carton',
  turno: 0.6,
};

const ETIQUETAS: readonly Solido[] = COLUMNAS.map(({ cual, rotulo, x }) => ({
  id: `etiqueta-${cual}`,
  pieza: `cuentas/${cual}`,
  forma: 'caja',
  en: [x, 0.3, DETRAS + 2.5],
  mide: [4.6, 0.05, 1.2],
  material: 'papel',
  turno: 0.65,
  impresos: [escrito(rotulo, 0.7)],
}));

const columnas = ({ vivos }: Estado): readonly Solido[] =>
  COLUMNAS.map(({ cual, x, tono }) => ({
    id: `columna-${cual}`,
    pieza: `cuentas/${cual}`,
    forma: 'caja',
    en: [x, 0.3, DETRAS],
    mide: [3.4, CUENTAS_DEL_PADRE[vivos][cual] / KB_POR_UNIDAD, 1.6],
    material: 'papel',
    tono,
    aparte: [0, 0, -1.5],
    turno: 0.7,
  }));

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [1, 1.5, -2], distancia: 78, grados: -18, altura: 44 },
  solidos: [
    ...MEMORIA,
    ...POR_PROCESO.flatMap(({ vive, solidos }) => (vive <= estado.vivos ? solidos : [])),
    PEANA,
    ...ETIQUETAS,
    ...columnas(estado),
  ],
});

const VIVOS_EN_CADA_PASO: readonly Estado['vivos'][] = [4, 4, 4, 4, 3, 2, 1, 1];

/** En qué estado está el dibujo en cada paso de los recorridos de la lámina. */
export const estadoDelPaso = (recorrido: string, paso: number): Estado =>
  recorrido === 'mueren-uno-a-uno' ? { vivos: VIVOS_EN_CADA_PASO[paso] ?? 1 } : INICIAL;
