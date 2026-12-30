/**
 * Un asignador en escalones: los hilos delante, su caché a un paso, las listas comunes detrás y el sistema al fondo.
 *
 * Cuanto más lejos hay que ir, más se tarda. La lista de 64 bytes de la primera CPU está viva, y su reserva es la de
 * `reserva.ts`. Los bloques libres de cada parte se ven uno a uno. Ejes del motor: x a la derecha, y hacia arriba,
 * z hacia quien mira. Cada unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { BLOQUES_POR_GRUPO, LOTE, hastaDonde, pedir } from './reserva.ts';
import type { Parte, Reserva } from './reserva.ts';

export type Estado = Reserva;

/** Después de un viaje largo: queda un lote casi entero delante y algo en cada parte. */
export const REPOSO: Estado = { delante: 7, traslado: LOTE, central: 16, paginas: 6 };

const VACIA: Estado = { delante: 0, traslado: 0, central: 0, paginas: 0 };
const TRAS_EL_VIAJE = pedir(VACIA);
/** La lista de una CPU que solo libera: casi llena, llena y vacía otra vez, con el lote en la caché de traslado. */
const CASI_LLENA: Estado = { ...REPOSO, traslado: 0 };
const LLENA: Estado = { ...CASI_LLENA, delante: LOTE };
const PASOS_DE = {
  'sin-salir-de-delante': [REPOSO, REPOSO, pedir(REPOSO)],
  'hasta-el-sistema': [VACIA, VACIA, VACIA, VACIA, VACIA, TRAS_EL_VIAJE, TRAS_EL_VIAJE],
  'desde-otro-hilo': [CASI_LLENA, LLENA, { ...LLENA, delante: 0, traslado: LOTE }, LLENA],
} as const;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const CPUS = 4;
const TAMANOS = [16, 64, 256] as const;
/** El tamaño que se sigue en la lámina, el de 64. */
const VIVO = 1;

const EN_LOS_HILOS = 20;
const EN_DELANTE = 12;
const EN_MEDIO = 1;
const EN_LA_CENTRAL = -7;
const EN_DETRAS = -16;
const EN_EL_SISTEMA = -25;
const ESCALON = 2;

const xDeCpu = (cpu: number): number => -18 + cpu * 12;
/** A un lado, para que el camino no pase por encima del nombre de la CPU. */
const xDelHilo = (cpu: number): number => xDeCpu(cpu) + 3.5;
const xDeTamano = (tamano: number): number => -14 + tamano * 14;

/** Una luz por cada sitio: encendida si hay algo libre en él. */
const encendidas = (hay: number, caben: number): Uint8Array =>
  Uint8Array.from({ length: caben }, (_, sitio) => (sitio < hay ? 255 : 0));

/** Lo que tienen las listas que no se siguen. Está quieto, y basta con que no sean todas iguales. */
const quietas = (cpu: number, tamano: number): number => 2 + ((cpu * 3 + tamano * 2) % (LOTE - 2));

function deLaCpu(cpu: number, { delante }: Estado): readonly Solido[] {
  const x = xDeCpu(cpu);
  return [
    {
      id: `hilo-${cpu}`,
      pieza: 'hilos',
      forma: 'cilindro',
      en: [xDelHilo(cpu), 0, EN_LOS_HILOS],
      mide: [3, 2.4, 3],
      material: 'laca',
      turno: 0,
    },
    {
      id: `cpu-${cpu}`,
      pieza: 'delante',
      forma: 'caja',
      en: [x, 0, EN_DELANTE],
      mide: [10, ESCALON, 7],
      material: 'carton',
      impresos: [{ texto: `CPU ${cpu}`, en: [-1.9, 2], cuerpo: 2.1, letra: 'codigo' }],
      turno: 0.2,
    },
    ...TAMANOS.map((bytes, tamano): Solido => {
      const hay = cpu === 0 && tamano === VIVO ? delante : quietas(cpu, tamano);
      return {
        id: `cpu-${cpu}-de-${bytes}`,
        pieza: 'delante/lista',
        forma: 'caja',
        en: [x + (tamano - 1) * 3, ESCALON, EN_DELANTE - 1.6],
        mide: [2.2, 0.3, 2.6],
        material: 'dato',
        copias: { cuantas: [1, LOTE, 1], paso: [0, 0.45, 0], luces: encendidas(hay, LOTE), edicion: hay },
        aparte: [0, 4, 0],
        turno: 0.8,
      };
    }),
  ];
}

const FILAS_DEL_GRUPO = 4;

function delTamano(bytes: number, tamano: number, { traslado, central }: Estado): readonly Solido[] {
  const x = xDeTamano(tamano);
  const vivo = tamano === VIVO;
  const libres = vivo ? central : 12;
  return [
    {
      id: `traslado-${bytes}`,
      pieza: 'traslado',
      forma: 'vaso',
      en: [x, ESCALON, EN_MEDIO],
      mide: [8, 2.4, 3.6],
      pared: 0.25,
      lleno: vivo ? traslado / LOTE : 0.5,
      material: 'vidrio',
      aparte: [0, 3, 0],
      turno: 0.4,
    },
    {
      id: `cerrojo-${bytes}`,
      pieza: 'cerrojo',
      forma: 'cilindro',
      en: [x + 5.6, ESCALON, EN_MEDIO],
      mide: [1.6, 1.6, 1.6],
      material: 'oro',
      aparte: [2, 2, 0],
      turno: 0.4,
    },
    {
      id: `central-${bytes}`,
      pieza: 'central',
      forma: 'caja',
      en: [x, 0, EN_LA_CENTRAL],
      mide: [10, 2 * ESCALON, 8],
      material: 'carton',
      tono: -0.2,
      impresos: [{ texto: `${bytes} bytes`, en: [0, 2.7], cuerpo: 1.7, letra: 'codigo' }],
      turno: 0.5,
    },
    {
      id: `grupo-${bytes}`,
      pieza: 'central/grupo',
      forma: 'caja',
      en: [x - 3.85, 2 * ESCALON, EN_LA_CENTRAL - 3],
      mide: [0.9, 0.5, 0.9],
      material: 'dato',
      copias: {
        cuantas: [BLOQUES_POR_GRUPO / FILAS_DEL_GRUPO, 1, FILAS_DEL_GRUPO],
        paso: [1.1, 0, 1.1],
        luces: encendidas(libres, BLOQUES_POR_GRUPO),
        edicion: libres,
      },
      aparte: [0, 4, 0],
      turno: 0.9,
    },
  ];
}

/** Las tres filas de páginas seguidas. Las libres que se siguen en la lámina se ven en la más larga. */
const FILAS_DE_PAGINAS = [
  { largo: 2, x: -17 },
  { largo: 4, x: -10 },
  { largo: 8, x: 1 },
] as const;

const dePaginas = ({ paginas }: Estado): readonly Solido[] =>
  FILAS_DE_PAGINAS.map(({ largo, x }): Solido => {
    const hay = largo === 8 ? paginas : largo;
    return {
      id: `paginas-${largo}`,
      pieza: 'detras',
      forma: 'caja',
      en: [x, 3 * ESCALON, EN_DETRAS],
      mide: [1.6, 0.25, 3.4],
      material: 'papel',
      copias: { cuantas: [largo, 1, 1], paso: [1.9, 0, 0], luces: encendidas(hay, largo), edicion: hay },
      aparte: [0, 3, 0],
      turno: 0.7,
    };
  });

const LLEGADAS: Readonly<Record<Parte, V3>> = {
  delante: [xDeCpu(0), ESCALON, EN_DELANTE],
  traslado: [xDeTamano(VIVO), ESCALON + 2.4, EN_MEDIO],
  central: [xDeTamano(VIVO), 2 * ESCALON + 0.5, EN_LA_CENTRAL],
  detras: [4, 3 * ESCALON + 0.25, EN_DETRAS],
  sistema: [0, 4 * ESCALON, EN_EL_SISTEMA],
};

/** De qué parte saldrá el próximo bloque: un hilo que llega hasta ella. */
const camino = (estado: Estado): Solido => ({
  id: 'camino',
  pieza: 'hilos',
  forma: 'hilo',
  en: [xDelHilo(0), 2.4, EN_LOS_HILOS],
  hasta: LLEGADAS[hastaDonde(estado)],
  radio: 0.16,
  arco: 0.3,
  material: 'cobre',
  luz: 1,
  turno: 0,
});

const FONDO: readonly Solido[] = [
  {
    id: 'tarima-de-en-medio',
    pieza: 'traslado',
    forma: 'caja',
    en: [0, 0, EN_MEDIO],
    mide: [42, ESCALON, 5],
    material: 'carton',
    tono: 0.1,
    turno: 0.4,
  },
  {
    id: 'tarima-de-detras',
    pieza: 'detras',
    forma: 'caja',
    en: [0, 0, EN_DETRAS],
    mide: [42, 3 * ESCALON, 6],
    material: 'carton',
    tono: -0.3,
    turno: 0.6,
  },
  {
    id: 'sistema',
    pieza: 'sistema',
    forma: 'caja',
    en: [0, 0, EN_EL_SISTEMA],
    mide: [42, 4 * ESCALON, 6],
    material: 'silicio',
    turno: 0.8,
  },
  {
    id: 'mapa',
    pieza: 'mapa',
    forma: 'caja',
    en: [28, 0, EN_LA_CENTRAL],
    mide: [6, 0.4, 20],
    material: 'papel',
    impresos: Array.from({ length: 8 }, (_, linea) => ({
      texto: `página ${linea}`,
      en: [0, -8 + linea * 2.3] as const,
      cuerpo: 1,
      letra: 'codigo' as const,
    })),
    aparte: [6, 0, 0],
    turno: 0.3,
  },
  {
    id: 'del-mapa-al-grupo',
    pieza: 'mapa',
    forma: 'hilo',
    en: [25, 0.4, EN_LA_CENTRAL],
    hasta: [xDeTamano(VIVO) + 5, 2 * ESCALON, EN_LA_CENTRAL],
    radio: 0.1,
    arco: 0.2,
    material: 'papel',
    turno: 0.3,
  },
];

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [2, 2, -3], distancia: 92, grados: -26, altura: 34 },
  solidos: [
    ...FONDO,
    ...Array.from({ length: CPUS }, (_, cpu) => deLaCpu(cpu, estado)).flat(),
    ...TAMANOS.flatMap((bytes, tamano) => delTamano(bytes, tamano, estado)),
    ...dePaginas(estado),
    camino(estado),
  ],
});
