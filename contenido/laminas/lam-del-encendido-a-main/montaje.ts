/**
 * El arranque del programa del capítulo, palabra a palabra.
 *
 * Una casilla es una palabra de cuatro bytes. Están las 65 que se graban en la flash y las 2048 de la SRAM, en filas
 * de 32, que son 128 bytes. Una casilla con luz tiene lo que el programa espera encontrar en ella. El procesador son
 * dos tiras de 32 casillas, una por bit, con el valor de cada registro. El sitio y el tamaño de cada cosa dentro del
 * chip son ilustración.
 *
 * Delante está lo que se mueve, y las direcciones crecen hacia el fondo. La pila queda en la otra punta de la SRAM, con
 * todo lo que nadie usa en medio.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface EstadoDelArranque {
  /** Cuántas de las dos primeras palabras ha leído ya el procesador. */
  readonly leidas: 0 | 1 | 2;
  /** Cuántas palabras de la caja ha copiado `arrancar`, de 8. */
  readonly copiadas: number;
  /** Cuántas ha puesto a cero, de 2. */
  readonly borradas: number;
  /** Si `arrancar` ha llamado ya a `main`. */
  readonly enMain: boolean;
}

const CAJA = 8;
const CEROS = 2;
const PILA = 0x20002000;
const ARRANCAR = 0x0800008c;
const MAIN = 0x0800005c;

/** Al llegar la corriente. */
export const REPOSO: EstadoDelArranque = { leidas: 0, copiadas: 0, borradas: 0, enMain: false };
const PREPARADO: EstadoDelArranque = { leidas: 2, copiadas: CAJA, borradas: CEROS, enMain: false };

/** De la corriente a `main`: una lectura, una palabra copiada o una palabra a cero en cada paso, y la llamada. */
export const PASOS: readonly EstadoDelArranque[] = [
  REPOSO,
  { ...REPOSO, leidas: 1 },
  ...Array.from({ length: CAJA + 1 }, (_, copiadas) => ({ ...PREPARADO, copiadas, borradas: 0 })),
  ...Array.from({ length: CEROS }, (_, i) => ({ ...PREPARADO, borradas: i + 1 })),
  { ...PREPARADO, enMain: true },
];

/** Lo que se ve mientras se cuenta cada paso del recorrido de la lámina, que junta las ocho vueltas del primer bucle. */
const CONTADOS: Readonly<Record<string, readonly EstadoDelArranque[]>> = {
  'hasta-main': [
    REPOSO,
    REPOSO,
    { ...REPOSO, leidas: 1 },
    { ...REPOSO, leidas: 2 },
    { ...REPOSO, leidas: 2 },
    { ...REPOSO, leidas: 2, copiadas: 1 },
    { ...PREPARADO, borradas: 0 },
    PREPARADO,
    { ...PREPARADO, enMain: true },
  ],
};

/** Cómo está en el paso `paso`, contado desde 0, de un recorrido de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): EstadoDelArranque {
  const estado = CONTADOS[recorrido]?.[paso];
  if (estado === undefined) throw new RangeError(`El arranque no tiene el paso ${paso} de «${recorrido}»`);
  return estado;
}

const COLUMNAS = 32;
const FILAS_DE_SRAM = 64;
const PASO = 1;
/** Una palabra es el doble de ancha que de honda, como cuatro bytes en fila. Así la SRAM entera cabe a la vista. */
const PASO_DE_FILA = 0.5;
const CASILLA: V3 = [0.84, 0.3, 0.4];
const SUELO = 0.4;

/** Dónde cae una palabra en una memoria que empieza en `origen`. Cada fila va detrás de la anterior. */
const donde = ([x, y, z]: V3, palabra: number): V3 => [
  x + (palabra % COLUMNAS) * PASO,
  y,
  z - Math.floor(palabra / COLUMNAS) * PASO_DE_FILA,
];

const FLASH: V3 = [-(COLUMNAS - 1) / 2, SUELO, 7.6];
const SRAM: V3 = [-(COLUMNAS - 1) / 2, SUELO, 2];

/** La última palabra de la SRAM. La pila empieza justo detrás. */
const FIN_DE_LA_SRAM = donde(SRAM, COLUMNAS * FILAS_DE_SRAM - 1);

const llenas = (cuantas: number, con: number): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, i) => (i < con ? 255 : 0));

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  readonly cuantas: number;
  /** Cuántas tienen ya lo que el programa espera. */
  readonly listas: number;
  readonly sube: number;
  readonly turno: number;
  readonly tono?: number;
}

/** Unas palabras seguidas, partidas donde acaba cada fila. */
function trozo(
  origen: V3,
  { id, pieza, desde, cuantas, listas, sube, turno, tono = 0 }: Trozo,
): readonly Solido[] {
  const solidos: Solido[] = [];
  for (let hechas = 0; hechas < cuantas;) {
    const primera = desde + hechas;
    const enEstaFila = Math.min(cuantas - hechas, COLUMNAS - (primera % COLUMNAS));
    const conLuz = Math.min(Math.max(listas - hechas, 0), enEstaFila);
    solidos.push({
      id: `${id}-${solidos.length}`,
      pieza,
      forma: 'caja',
      en: donde(origen, primera),
      mide: CASILLA,
      material: 'papel',
      tono,
      aparte: [0, sube, 0],
      turno,
      copias: {
        cuantas: [enEstaFila, 1, 1],
        paso: [PASO, 1, 1],
        luces: llenas(enEstaFila, conLuz),
        edicion: conLuz,
      },
    });
    hechas += enEstaFila;
  }
  return solidos;
}

/** Los trozos de la flash, con las palabras que ocupa cada uno en el programa del capítulo. */
export const EN_LA_FLASH = [
  { id: 'vectores', pieza: 'flash/vectores', desde: 0, cuantas: 2 },
  { id: 'funciones', pieza: 'flash/funciones', desde: 2, cuantas: 33 },
  { id: 'arrancar', pieza: 'flash/arrancar', desde: 35, cuantas: 22 },
  { id: 'copia', pieza: 'flash/copia-de-la-caja', desde: 57, cuantas: CAJA },
] as const;

/** Lo que sube cada trozo de la flash al despiezar, y cuándo le toca. */
const saleDeLaFlash = (i: number) => ({ sube: 3 + 1.6 * i, turno: 0.25 + 0.1 * i });
const COPIA = EN_LA_FLASH.findIndex(({ id }) => id === 'copia');
const CAJA_EN_LA_SRAM = { sube: 3, turno: 0.7 };

const FLASH_GRABADA: readonly Solido[] = EN_LA_FLASH.flatMap(({ cuantas, ...suyo }, i) =>
  trozo(FLASH, {
    ...suyo,
    cuantas,
    listas: cuantas,
    ...saleDeLaFlash(i),
    tono: i % 2 === 0 ? 0 : -0.35,
  }),
);

const BASES: readonly Solido[] = [
  {
    id: 'chip',
    forma: 'caja',
    en: [0, -0.6, -7.5],
    mide: [36, 0.6, 49],
    material: 'silicio',
    tono: -0.3,
  },
  {
    id: 'flash',
    pieza: 'flash',
    forma: 'caja',
    en: [0, 0, 7.6],
    mide: [COLUMNAS + 1, SUELO, 3.2],
    material: 'carton',
    impresos: [{ texto: 'Flash', en: [-14.6, 0.95], cuerpo: 0.9 }],
  },
  {
    id: 'sram',
    pieza: 'sram',
    forma: 'caja',
    en: [0, 0, -13.2],
    mide: [COLUMNAS + 1, SUELO, 35],
    material: 'carton',
    impresos: [{ texto: 'SRAM', en: [-14.6, 16.6], cuerpo: 0.9 }],
  },
  // Las 2038 palabras en las que no hay variables. Traen ruido y nadie las usa todavía.
  {
    id: 'sram-sin-usar',
    pieza: 'sram',
    forma: 'caja',
    en: donde(SRAM, COLUMNAS * (FILAS_DE_SRAM - 1)),
    mide: [CASILLA[0], 0.08, CASILLA[2]],
    material: 'papel',
    tono: 0.4,
    copias: {
      cuantas: [COLUMNAS, 1, FILAS_DE_SRAM],
      paso: [PASO, 1, PASO_DE_FILA],
    },
  },
];

/** Una tira de 32 casillas, con el bit más alto a la izquierda. */
function registro(id: string, pieza: string, valor: number, z: number, turno: number): Solido {
  const luces = Uint8Array.from({ length: 32 }, (_, i) => (((valor >>> (31 - i)) & 1) === 1 ? 255 : 0));
  return {
    id,
    pieza,
    forma: 'caja',
    en: [-9.3, 0.9, z],
    mide: [0.5, 0.3, 1.1],
    material: 'papel',
    aparte: [0, 4, 0],
    turno,
    copias: { cuantas: [32, 1, 1], paso: [0.6, 1, 1], luces, edicion: valor },
  };
}

const PROCESADOR: Solido = {
  id: 'procesador',
  pieza: 'procesador',
  forma: 'caja',
  en: [0, 0, 13],
  mide: [24, 0.9, 5],
  material: 'carton',
  tono: -0.2,
  impresos: [{ texto: 'Procesador', en: [-8.8, 2.05], cuerpo: 0.8 }],
};

/** Cada palabra de la caja, en la flash hasta que `arrancar` se la lleva a la SRAM. El original se queda. */
const viajeras = (copiadas: number): readonly Solido[] =>
  Array.from({ length: CAJA }, (_, i): Solido => {
    const llegada = i < copiadas;
    const [x, y, z] = llegada ? donde(SRAM, i) : donde(FLASH, 57 + i);
    const { sube, turno } = llegada ? CAJA_EN_LA_SRAM : saleDeLaFlash(COPIA);
    return {
      id: `palabra-${i}`,
      pieza: llegada ? 'sram/caja' : 'flash/copia-de-la-caja',
      forma: 'caja',
      en: [x, y + 0.3, z],
      mide: [0.7, 0.25, 0.3],
      material: 'dato',
      luz: 1,
      aparte: [0, sube, 0],
      turno,
    };
  });

export const montaje = ({ leidas, copiadas, borradas, enMain }: EstadoDelArranque): Montaje => ({
  metros: 1e-4,
  pose: { mira: [0, 2, 4], distancia: 80, grados: -20, altura: 36 },
  solidos: [
    ...BASES,
    ...FLASH_GRABADA,
    ...trozo(SRAM, {
      id: 'caja',
      pieza: 'sram/caja',
      desde: 0,
      cuantas: CAJA,
      listas: copiadas,
      ...CAJA_EN_LA_SRAM,
    }),
    ...trozo(SRAM, {
      id: 'ceros',
      pieza: 'sram/ceros',
      desde: CAJA,
      cuantas: CEROS,
      listas: borradas,
      sube: 4.6,
      turno: 0.8,
      tono: -0.35,
    }),
    ...trozo(SRAM, {
      id: 'pila',
      pieza: 'sram/pila',
      desde: COLUMNAS * FILAS_DE_SRAM - 2,
      cuantas: 2,
      listas: 0,
      sube: 3,
      turno: 0.9,
    }),
    ...viajeras(copiadas),
    PROCESADOR,
    registro('puntero-de-pila', 'procesador/puntero-de-pila', leidas > 0 ? PILA : 0, 12.4, 0),
    registro(
      'contador',
      'procesador/contador-de-programa',
      enMain ? MAIN : leidas > 1 ? ARRANCAR : 0,
      14,
      0.1,
    ),
    {
      id: 'hilo-de-la-pila',
      pieza: 'procesador/puntero-de-pila',
      forma: 'hilo',
      en: [12, 0.8, 12.4],
      // Al encender no apunta a nada. Llega a la SRAM cuando el procesador lee la primera palabra.
      hasta: leidas > 0 ? FIN_DE_LA_SRAM : [13, 0, 12.4],
      radio: 0.08,
      arco: leidas > 0 ? 5 : 0.2,
      material: 'papel',
      luz: leidas > 0 ? 0.5 : 0,
    },
  ],
});
