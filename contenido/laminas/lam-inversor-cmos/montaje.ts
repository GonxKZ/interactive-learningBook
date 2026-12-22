/**
 * Un inversor CMOS tal como se fabrica: dos transistores en el mismo silicio y el metal que los une por encima.
 *
 * El pMOS está al fondo y el nMOS delante, así que en la página uno queda arriba y el otro abajo, como en los
 * esquemas. El camino de cada transistor va de izquierda a derecha, de la fuente al drenador, y el mando lo cruza
 * por encima. Las proporciones no son las de ningún chip.
 *
 * Una unidad son diez nanómetros.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Bit = 0 | 1;

export interface Estado {
  readonly entrada: Bit;
  /** Qué canales hay formados. Entre un nivel y otro hay un momento en que no hay ninguno. */
  readonly canalP: Bit;
  readonly canalN: Bit;
  /** Cuánta carga tiene la salida, de 0 a 1. */
  readonly salida: number;
  /** El transistor al que se le ha levantado lo de encima para que se le vea el canal. */
  readonly destapado?: 'pmos' | 'nmos';
}

const CON_UN_CERO: Estado = { entrada: 0, canalP: 1, canalN: 0, salida: 1 };
const CON_UN_UNO: Estado = { entrada: 1, canalP: 0, canalN: 1, salida: 0 };

export const REPOSO = CON_UN_CERO;

/** Un estado por cada paso escrito en la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'entra-un-uno': [
    { ...CON_UN_CERO, entrada: 1 },
    { entrada: 1, canalP: 0, canalN: 0, salida: 1, destapado: 'pmos' },
    { entrada: 1, canalP: 0, canalN: 1, salida: 1, destapado: 'nmos' },
    { entrada: 1, canalP: 0, canalN: 1, salida: 0.4 },
    CON_UN_UNO,
  ],
  'entra-un-cero': [
    CON_UN_UNO,
    { ...CON_UN_UNO, entrada: 0 },
    { entrada: 0, canalP: 0, canalN: 0, salida: 0, destapado: 'nmos' },
    { entrada: 0, canalP: 1, canalN: 0, salida: 0, destapado: 'pmos' },
    { entrada: 0, canalP: 1, canalN: 0, salida: 0.6 },
    CON_UN_CERO,
  ],
};

/** Cómo está en cada paso de los recorridos de la lámina, contados desde 0. Uno que no conoce es un error. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}

type Apartado = Pick<Solido, 'aparte' | 'turno'>;

const METAL: Apartado = { aparte: [0, 11, 0], turno: 0 };
const MANDOS: Apartado = { aparte: [0, 6.5, 0], turno: 0.3 };
const OXIDO: Apartado = { aparte: [0, 3.2, 0], turno: 0.6 };
const CANAL: Apartado = { aparte: [0, 1.6, 0], turno: 0.9 };

const SUPERFICIE = 5;
const ALTURA_DEL_METAL = 14;
const EXTREMO = 9;
const FONDO = 9;
const GROSOR = 1.6;

const OBLEA: Solido = {
  id: 'oblea',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [42, SUPERFICIE, 42],
  material: 'silicio',
};

/** Un taco de tungsteno que baja del metal a lo que hay debajo. */
const taco = (id: string, pieza: string, [x, y, z]: V3, luz: number): Solido => ({
  ...METAL,
  id,
  pieza,
  forma: 'cilindro',
  en: [x, y, z],
  mide: [2.4, ALTURA_DEL_METAL - y, 2.4],
  material: 'tungsteno',
  luz,
});

const pista = (
  id: string,
  pieza: string,
  [x, z]: readonly [x: number, z: number],
  [ancho, fondo]: readonly [ancho: number, fondo: number],
  luz: number,
  texto?: string,
): Solido => ({
  ...METAL,
  id,
  pieza,
  forma: 'caja',
  en: [x, ALTURA_DEL_METAL, z],
  mide: [ancho, GROSOR, fondo],
  material: 'cobre',
  luz,
  ...(texto !== undefined && { impresos: [{ texto, en: [0, 0], cuerpo: 2 }] }),
});

/** Lo que vale cada parte de un transistor en este momento. */
interface Transistor {
  readonly id: 'pmos' | 'nmos';
  readonly z: number;
  readonly mando: Bit;
  readonly canal: Bit;
  readonly fuente: Bit;
  readonly drenador: number;
}

function transistor({ id, z, mando, canal, fuente, drenador }: Transistor): readonly Solido[] {
  // Las zonas de los extremos se fabrican con impurezas contrarias en cada clase, y por eso no son del mismo tono.
  const tono = id === 'pmos' ? 0.55 : -0.55;
  const zona = (cual: 'fuente' | 'drenador', x: number, luz: number): Solido => ({
    id: `${id}-${cual}`,
    pieza: `${id}/${cual}`,
    forma: 'caja',
    en: [x, SUPERFICIE - 2, z],
    mide: [9, 2.1, 9],
    material: 'silicio',
    tono,
    luz: luz * 0.6,
    aparte: [0, 0.6, 0],
    turno: 1,
  });
  return [
    // El cuerpo da nombre al transistor entero: un cerco en la superficie alrededor de sus partes.
    {
      id: `${id}-cuerpo`,
      pieza: id,
      forma: 'caja',
      en: [0, SUPERFICIE - 3, z],
      mide: [31, 3.02, 12.5],
      material: 'silicio',
      tono: -tono * 0.4,
      impresos: [{ texto: id === 'pmos' ? 'pMOS' : 'nMOS', en: [-10, 5.5], cuerpo: 1.2 }],
    },
    zona('fuente', -EXTREMO, fuente),
    zona('drenador', EXTREMO, drenador),
    {
      ...CANAL,
      id: `${id}-canal`,
      pieza: `${id}/canal`,
      forma: 'caja',
      en: [0, SUPERFICIE - 0.3, z],
      mide: [9, canal === 1 ? 0.35 : 0.05, 9],
      material: 'silicio',
      tono: canal === 1 ? tono : 0,
      luz: canal * 0.9,
    },
    {
      ...OXIDO,
      id: `${id}-oxido`,
      pieza: `${id}/oxido`,
      forma: 'caja',
      en: [0, SUPERFICIE + 0.1, z],
      mide: [8.6, 0.8, 9.6],
      material: 'oxido',
    },
    {
      ...MANDOS,
      id: `${id}-mando`,
      pieza: `${id}/mando`,
      forma: 'caja',
      en: [0, SUPERFICIE + 0.9, z],
      mide: [8.6, 3, 9.6],
      material: 'electrodo',
      luz: mando * 0.8,
    },
  ];
}

/** El color solo no basta para saber si hay un 0 o un 1. Mientras cambia no es ni lo uno ni lo otro. */
const conSuValor = (nombre: string, vale: number): string =>
  Number.isInteger(vale) ? `${nombre} ${String(vale)}` : nombre;

function metales({ entrada, salida }: Estado): readonly Solido[] {
  const zona = SUPERFICIE + 0.1;
  return [
    pista('rail-de-alimentacion', 'alimentacion', [0, -18.5], [42, 4], 1, 'alimentación'),
    pista('baja-a-la-fuente-p', 'alimentacion', [-EXTREMO, -11.75], [4, 9.5], 1),
    taco('taco-de-la-fuente-p', 'alimentacion', [-EXTREMO, zona, -FONDO], 1),
    pista('rail-de-tierra', 'tierra', [0, 18.5], [42, 4], 0, 'tierra'),
    pista('baja-a-la-fuente-n', 'tierra', [-EXTREMO, 11.75], [4, 9.5], 0),
    taco('taco-de-la-fuente-n', 'tierra', [-EXTREMO, zona, FONDO], 0),
    pista('une-los-drenadores', 'salida', [EXTREMO, 0], [4, 22], salida),
    pista('se-va-la-salida', 'salida', [16, 0], [10, 4], salida, conSuValor('salida', salida)),
    taco('taco-del-drenador-p', 'salida', [EXTREMO, zona, -FONDO], salida),
    taco('taco-del-drenador-n', 'salida', [EXTREMO, zona, FONDO], salida),
    pista('llega-la-entrada', 'entrada', [-9.4, 0], [23, 4], entrada, conSuValor('entrada', entrada)),
    taco('taco-de-los-mandos', 'entrada', [0, SUPERFICIE + 3.9, 0], entrada),
    {
      ...MANDOS,
      id: 'une-los-mandos',
      pieza: 'entrada',
      forma: 'caja',
      en: [0, SUPERFICIE + 0.9, 0],
      mide: [4, 3, 8.4],
      material: 'electrodo',
      luz: entrada * 0.8,
    },
  ];
}

/** Lo que hay que levantar para ver cada canal. La entrada pasa por delante del pMOS, y la tierra, por delante del nMOS. */
const PARA_VER_EL_CANAL: Readonly<Record<'pmos' | 'nmos', Readonly<Record<string, number>>>> = {
  pmos: { 'pmos/oxido': 9, 'pmos/mando': 11, entrada: 11 },
  nmos: { 'nmos/oxido': 9, 'nmos/mando': 11, tierra: 13 },
};

const destapar = (solidos: readonly Solido[], cual: Estado['destapado']): readonly Solido[] =>
  cual === undefined
    ? solidos
    : solidos.map((solido) => {
        const [x, y, z] = solido.en;
        return { ...solido, en: [x, y + (PARA_VER_EL_CANAL[cual][solido.pieza ?? ''] ?? 0), z] };
      });

export function montaje(estado: Estado): Montaje {
  const { entrada, canalP, canalN, salida, destapado } = estado;
  return {
    metros: 1e-8,
    pose: { mira: [1.8, 8.5, -0.4], distancia: 138, grados: -28, altura: 42 },
    solidos: destapar(
      [
        OBLEA,
        ...transistor({
          id: 'pmos',
          z: -FONDO,
          mando: entrada,
          canal: canalP,
          fuente: 1,
          drenador: salida,
        }),
        ...transistor({
          id: 'nmos',
          z: FONDO,
          mando: entrada,
          canal: canalN,
          fuente: 0,
          drenador: salida,
        }),
        ...metales(estado),
      ],
      destapado,
    ),
  };
}
