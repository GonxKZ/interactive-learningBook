/**
 * Sesenta y cuatro bytes del montón y, detrás, los ocho de su sombra.
 *
 * Cada byte es una losa de una unidad de ancho, así que las anchuras son las de verdad: el bloque mide 13, sus
 * zonas rojas 16 y cada byte de sombra 1. Un byte de sombra es un vaso de ocho de alto, lleno hasta donde llegan
 * los bytes que se pueden tocar. Las lecturas son placas que flotan sobre los bytes que quieren leer, y su hilo
 * pasa por la cuenta antes de llegar a un vaso.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es medio centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

export const ACCESOS = ['pasa', 'avisa', 'tarde'] as const;
export type Acceso = (typeof ACCESOS)[number];

export interface Estado {
  /** La lectura que se está comprobando. */
  readonly acceso: Acceso | null;
  /** De 0 a 1: cuánto ha avanzado su hilo, de la placa a la cuenta y de la cuenta al vaso. */
  readonly avance: number;
}

export const REPOSO: Estado = { acceso: null, avance: 0 };

/** Con el hilo en la placa, en la cuenta, que lleva a la sombra, y en los bytes que se leen. */
const EN_LA_PLACA = 0;
const EN_LA_CUENTA = 0.5;
const EN_LOS_BYTES = 1;
const PASOS_DE = {
  'una-lectura-buena': [
    { acceso: 'pasa', avance: EN_LA_PLACA },
    { acceso: 'pasa', avance: EN_LA_CUENTA },
    { acceso: 'pasa', avance: EN_LA_CUENTA },
    { acceso: 'pasa', avance: EN_LOS_BYTES },
  ],
  'una-lectura-mala': [
    { acceso: 'avisa', avance: EN_LA_PLACA },
    { acceso: 'avisa', avance: EN_LA_CUENTA },
    { acceso: 'avisa', avance: EN_LA_CUENTA },
    { acceso: 'avisa', avance: EN_LOS_BYTES },
    { acceso: 'avisa', avance: EN_LOS_BYTES },
  ],
  'un-puntero-viejo': [REPOSO, REPOSO, REPOSO, { acceso: 'tarde', avance: EN_LOS_BYTES }],
} as const;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

export const BYTES = 64;
export const POR_GRUPO = 8;

/** Los tramos de la memoria, de izquierda a derecha, y cuántos bytes ocupa cada uno. */
export const TRAMOS = [
  { pieza: 'zona-de-a', bytes: 16, material: 'carton', alto: 2.2, rotulo: 'zona roja' },
  { pieza: 'a', bytes: 13, material: 'papel', alto: 1.4, rotulo: 'a, 13 bytes' },
  { pieza: 'sobran', bytes: 3, material: 'carton', alto: 1.4, rotulo: '3' },
  { pieza: 'zona-de-b', bytes: 16, material: 'carton', alto: 2.2, rotulo: 'zona roja' },
  { pieza: 'b', bytes: 16, material: 'papel', alto: 0.5, rotulo: 'b, liberado' },
] as const;

/** Los ocho bytes de sombra: qué pone en cada uno y cuántos de sus ocho bytes se pueden tocar. */
export const SOMBRA = [
  { pieza: 'fa-de-a', valor: 'fa', buenos: 0 },
  { pieza: 'fa-de-a', valor: 'fa', buenos: 0 },
  { pieza: 'cero', valor: '00', buenos: 8 },
  { pieza: 'cinco', valor: '05', buenos: 5 },
  { pieza: 'fa-de-b', valor: 'fa', buenos: 0 },
  { pieza: 'fa-de-b', valor: 'fa', buenos: 0 },
  { pieza: 'fd', valor: 'fd', buenos: 0 },
  { pieza: 'fd', valor: 'fd', buenos: 0 },
] as const;

/** Desde qué byte lee cada una y cuántos. */
export const LECTURAS: Readonly<Record<Acceso, { readonly desde: number; readonly bytes: 1 | 2 | 4 | 8 }>> = {
  pasa: { desde: 24, bytes: 4 },
  avisa: { desde: 28, bytes: 4 },
  tarde: { desde: 50, bytes: 1 },
};

const FONDO = 6;
const FONDO_DE_LA_SOMBRA = -20;
const ANCHO_DEL_VASO = 3;
const CUENTA = { x: 0, y: 11, z: -10 } as const;
const ALTURA_DE_LAS_PLACAS = 6;

const enX = (byte: number): number => byte - BYTES / 2;

function tramo(indice: number): readonly Solido[] {
  const este = TRAMOS[indice];
  if (este === undefined) return [];
  const { pieza, bytes, material, alto, rotulo } = este;
  const desde = TRAMOS.slice(0, indice).reduce((suma, { bytes: suyos }) => suma + suyos, 0);
  const juntos = { pieza, aparte: [0, 0, pieza === 'a' || pieza === 'b' ? 5 : 0], turno: 0.8 } as const;
  return [
    {
      ...juntos,
      id: pieza,
      forma: 'caja',
      en: [enX(desde) + 0.5, 0, 0],
      mide: [0.92, alto, FONDO],
      material,
      tono: pieza === 'b' ? -0.25 : pieza === 'sobran' ? -0.35 : 0,
      copias: { cuantas: [bytes, 1, 1], paso: [1, 0, 0] },
    },
    // El nombre va en su propia tira. Impreso en las losas, saldría una vez en cada una.
    {
      ...juntos,
      id: `nombre-de-${pieza}`,
      forma: 'caja',
      en: [enX(desde) + bytes / 2, 0, FONDO / 2 + 1.5],
      mide: [bytes - 0.4, 0.15, 2],
      material: 'papel',
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 1.4 }],
    },
  ];
}

function vaso(grupo: number): readonly Solido[] {
  const este = SOMBRA[grupo];
  if (este === undefined) return [];
  const { pieza, valor, buenos } = este;
  const x = enX(grupo * POR_GRUPO + POR_GRUPO / 2);
  return [
    {
      id: `sombra-${String(grupo)}`,
      pieza,
      forma: 'vaso',
      en: [x, 0.6, FONDO_DE_LA_SOMBRA],
      mide: [ANCHO_DEL_VASO, POR_GRUPO, ANCHO_DEL_VASO],
      pared: 0.25,
      lleno: buenos / POR_GRUPO,
      material: buenos === 0 ? 'carton' : 'papel',
      luz: buenos === 0 ? 0 : 0.6,
      aparte: [0, 4, 0],
      turno: 0.4,
    },
    {
      id: `valor-${String(grupo)}`,
      pieza,
      forma: 'caja',
      en: [x, 0.6, FONDO_DE_LA_SOMBRA + 3.4],
      mide: [ANCHO_DEL_VASO, 0.2, 2.2],
      material: 'papel',
      impresos: [{ texto: valor, en: [0, 0], cuerpo: 1.6, letra: 'codigo' }],
      aparte: [0, 4, 0],
      turno: 0.4,
    },
    ...[0, POR_GRUPO].map((borde): Solido => ({
      id: `abanico-${String(grupo)}-${String(borde)}`,
      pieza,
      forma: 'hilo',
      en: [x, 0.6, FONDO_DE_LA_SOMBRA + 4.6],
      hasta: [enX(grupo * POR_GRUPO + borde), 0.2, -FONDO / 2 - 0.4],
      radio: 0.05,
      material: 'cobre',
    })),
  ];
}

type Punto = readonly [x: number, y: number, z: number];

const entre = (a: Punto, b: Punto, t: number): Punto => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function lectura(acceso: Acceso, estado: Estado): readonly Solido[] {
  const { desde, bytes } = LECTURAS[acceso];
  const x = enX(desde + bytes / 2);
  const placa: Solido = {
    id: `placa-${acceso}`,
    pieza: acceso,
    forma: 'caja',
    en: [x, ALTURA_DE_LAS_PLACAS, 0],
    mide: [bytes - 0.2, 0.4, FONDO - 1],
    material: 'dato',
    luz: estado.acceso === acceso ? 1 : 0.3,
    impresos: [{ texto: String(bytes), en: [0, 0], cuerpo: 1.2 }],
    aparte: [0, 5, 0],
    turno: 0,
  };
  if (estado.acceso !== acceso) return [placa];
  const sale: Punto = [x, ALTURA_DE_LAS_PLACAS + 0.4, 0];
  const cuenta: Punto = [CUENTA.x, CUENTA.y, CUENTA.z];
  const grupo = Math.floor(desde / POR_GRUPO);
  const llega: Punto = [enX(grupo * POR_GRUPO + POR_GRUPO / 2), POR_GRUPO + 0.8, FONDO_DE_LA_SOMBRA];
  const hilo = (id: string, en: Punto, hasta: Punto): Solido => ({
    id,
    pieza: acceso,
    forma: 'hilo',
    en,
    hasta,
    radio: 0.1,
    material: 'dato',
    luz: 1,
  });
  const primero = Math.min(1, estado.avance * 2);
  const segundo = Math.max(0, estado.avance * 2 - 1);
  return [
    placa,
    ...(primero > 0 ? [hilo('hilo-a-la-cuenta', sale, entre(sale, cuenta, primero))] : []),
    ...(segundo > 0 ? [hilo('hilo-a-la-sombra', cuenta, entre(cuenta, llega, segundo))] : []),
  ];
}

const LO_DEMAS: readonly Solido[] = [
  {
    id: 'mesa-de-la-memoria',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, -0.6, 0.6],
    mide: [BYTES + 2, 0.5, FONDO + 5],
    material: 'papel',
    tono: -0.1,
    aparte: [0, -2, 0],
    turno: 1,
  },
  {
    id: 'mesa-de-la-sombra',
    pieza: 'sombra',
    forma: 'caja',
    en: [0, 0, FONDO_DE_LA_SOMBRA + 1],
    mide: [BYTES + 2, 0.5, 8.4],
    material: 'papel',
    tono: -0.1,
    aparte: [0, -2, 0],
    turno: 1,
  },
  {
    id: 'apuntes',
    pieza: 'apuntes',
    forma: 'caja',
    en: [enX(8), 2.3, 0],
    mide: [12, 0.25, 3.6],
    material: 'papel',
    impresos: [
      { texto: 'mide 13 bytes', en: [0, -0.8], cuerpo: 1 },
      { texto: 'y quién lo pidió', en: [0, 0.8], cuerpo: 1 },
    ],
    aparte: [0, 6, 0],
    turno: 0.2,
  },
  {
    id: 'cuenta',
    pieza: 'cuenta',
    forma: 'caja',
    en: [CUENTA.x, CUENTA.y - 0.4, CUENTA.z],
    mide: [27, 0.4, 3.6],
    material: 'carton',
    impresos: [{ texto: '(dirección >> 3) + 0x7fff8000', en: [0, 0], cuerpo: 1.6, letra: 'codigo' }],
    aparte: [0, 6, 0],
    turno: 0.6,
  },
  {
    id: 'cola',
    pieza: 'cuarentena',
    forma: 'vaso',
    en: [BYTES / 2 + 10, 0, 0],
    mide: [14, 2.4, FONDO + 1],
    pared: 0.4,
    material: 'carton',
    aparte: [6, 0, 0],
    turno: 0.7,
  },
  {
    id: 'turno-de-b',
    pieza: 'cuarentena',
    forma: 'caja',
    en: [BYTES / 2 + 5.4, 0.5, 0],
    mide: [2.4, 3, FONDO - 2],
    material: 'papel',
    impresos: [{ texto: 'b', en: [0, 0.8], cuerpo: 1.6 }],
    aparte: [6, 3, 0],
    turno: 0.7,
  },
  {
    id: 'los-de-antes',
    pieza: 'cuarentena',
    forma: 'caja',
    en: [BYTES / 2 + 8.6, 0.5, 0],
    mide: [2.4, 2.6, FONDO - 2],
    material: 'papel',
    tono: -0.3,
    copias: { cuantas: [3, 1, 1], paso: [3, 0, 0] },
    aparte: [6, 3, 0],
    turno: 0.7,
  },
  {
    id: 'hilo-a-la-cola',
    pieza: 'cuarentena',
    forma: 'hilo',
    en: [enX(BYTES) - 0.5, 0.6, 0],
    hasta: [BYTES / 2 + 5.4, 3.5, -1.2],
    radio: 0.06,
    arco: 2,
    material: 'cobre',
  },
];

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.005,
  pose: { mira: [4, 3, -7], distancia: 92, grados: -16, altura: 34 },
  solidos: [
    ...LO_DEMAS,
    ...TRAMOS.flatMap((_, indice) => tramo(indice)),
    ...SOMBRA.flatMap((_, grupo) => vaso(grupo)),
    ...ACCESOS.flatMap((acceso) => lectura(acceso, estado)),
  ],
});
