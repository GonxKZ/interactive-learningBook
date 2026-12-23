/**
 * Las direcciones de un Cortex-M4: las siete regiones que fija Arm, los alias de los bits y lo que un
 * fabricante concreto ha puesto dentro. Todas las direcciones son números enteros entre 0 y 2³² − 1.
 *
 * Fuente: ARM DUI 0553A, §2.2 (mapa), §2.2.3 (qué se permite en cada región) y §2.2.5 (alias).
 */
import type { IdPieza } from '../compartido/identificadores.ts';

export const DIRECCION_MAXIMA = 0xffffffff;

/** Cómo trata el procesador los accesos a una región si nadie ha programado la MPU. */
export type TipoDeMemoria = 'normal' | 'dispositivo' | 'muy-ordenada';

export interface RegionDelMapa {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly ingles: string;
  readonly desde: number;
  /** La última dirección, incluida. */
  readonly hasta: number;
  readonly tipo: TipoDeMemoria;
  /** Si el procesador acepta ejecutar instrucciones que estén ahí. */
  readonly ejecutable: boolean;
}

const CODIGO: RegionDelMapa = {
  id: 'codigo',
  nombre: 'Código',
  ingles: 'Code',
  desde: 0x00000000,
  hasta: 0x1fffffff,
  tipo: 'normal',
  ejecutable: true,
};

export const MAPA: readonly RegionDelMapa[] = [
  CODIGO,
  {
    id: 'sram',
    nombre: 'SRAM',
    ingles: 'SRAM',
    desde: 0x20000000,
    hasta: 0x3fffffff,
    tipo: 'normal',
    ejecutable: true,
  },
  {
    id: 'perifericos',
    nombre: 'Periféricos',
    ingles: 'Peripheral',
    desde: 0x40000000,
    hasta: 0x5fffffff,
    tipo: 'dispositivo',
    ejecutable: false,
  },
  {
    id: 'ram-externa',
    nombre: 'RAM externa',
    ingles: 'External RAM',
    desde: 0x60000000,
    hasta: 0x9fffffff,
    tipo: 'normal',
    ejecutable: true,
  },
  {
    id: 'dispositivos-externos',
    nombre: 'Dispositivos externos',
    ingles: 'External device',
    desde: 0xa0000000,
    hasta: 0xdfffffff,
    tipo: 'dispositivo',
    ejecutable: false,
  },
  {
    id: 'bus-privado',
    nombre: 'Bus privado del procesador',
    ingles: 'Private peripheral bus',
    desde: 0xe0000000,
    hasta: 0xe00fffff,
    tipo: 'muy-ordenada',
    ejecutable: false,
  },
  {
    id: 'fabricante',
    nombre: 'Del fabricante',
    ingles: 'Vendor-specific memory',
    desde: 0xe0100000,
    hasta: DIRECCION_MAXIMA,
    tipo: 'dispositivo',
    ejecutable: false,
  },
];

const esDireccion = (numero: number): boolean =>
  Number.isInteger(numero) && numero >= 0 && numero <= DIRECCION_MAXIMA;

export function regionDe(direccion: number): RegionDelMapa {
  if (!esDireccion(direccion)) throw new RangeError(`${direccion} no es una dirección de 32 bits`);
  return MAPA.find(({ hasta }) => direccion <= hasta) ?? CODIGO;
}

/** Un bit de la memoria: el byte en el que está y su número dentro de él, del 0 al 7. */
export interface BitDeMemoria {
  readonly direccion: number;
  readonly bit: number;
}

interface ZonaDeBits {
  readonly zona: number;
  readonly alias: number;
}

const MEBIBYTE = 0x100000;
const BYTES_DE_ALIAS_POR_BYTE = 32;
const BYTES_DE_ALIAS_POR_BIT = 4;

/** Las dos zonas de 1 MiB cuyos bits tienen palabra propia, y dónde empieza su alias de 32 MiB. */
export const ZONAS_DE_BITS: readonly ZonaDeBits[] = [
  { zona: 0x20000000, alias: 0x22000000 },
  { zona: 0x40000000, alias: 0x42000000 },
];

const empieza = (donde: number, cuantos: number, direccion: number): boolean =>
  direccion >= donde && direccion < donde + cuantos;

/** El alias de un bit de la palabra que empieza en `direccion`, contado del 0 al 31; `null` si no tiene. */
export function aliasDelBit(direccion: number, bit: number): number | null {
  if (!Number.isInteger(bit) || bit < 0 || bit > 31) return null;
  const byte = direccion + Math.floor(bit / 8);
  const zona = ZONAS_DE_BITS.find((candidata) => empieza(candidata.zona, MEBIBYTE, byte));
  if (zona === undefined) return null;
  return zona.alias + (byte - zona.zona) * BYTES_DE_ALIAS_POR_BYTE + (bit % 8) * BYTES_DE_ALIAS_POR_BIT;
}

/** Qué bit cambia escribir en esta dirección; `null` si no es de un alias. */
export function bitDelAlias(direccion: number): BitDeMemoria | null {
  const zona = ZONAS_DE_BITS.find((candidata) =>
    empieza(candidata.alias, MEBIBYTE * BYTES_DE_ALIAS_POR_BYTE, direccion),
  );
  if (zona === undefined) return null;
  const distancia = direccion - zona.alias;
  return {
    direccion: zona.zona + Math.floor(distancia / BYTES_DE_ALIAS_POR_BYTE),
    bit: Math.floor((distancia % BYTES_DE_ALIAS_POR_BYTE) / BYTES_DE_ALIAS_POR_BIT),
  };
}

/** Un circuito que contesta en unas direcciones. */
export interface Ocupante {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly desde: number;
  readonly hasta: number;
  readonly clase: 'flash' | 'sram' | 'periferico' | 'del-procesador';
}

/**
 * Lo que el modelo conoce de un STM32F429: sus dos memorias y uno de sus puertos (guía de cpq, «Memory and
 * registers») y el bloque de control que llevan todos los Cortex-M4 (ARM DUI 0553A, §4.3).
 */
export const STM32F429: readonly Ocupante[] = [
  { id: 'flash', nombre: 'Flash de 2 MiB', desde: 0x08000000, hasta: 0x081fffff, clase: 'flash' },
  { id: 'memoria-sram', nombre: 'SRAM de 192 KiB', desde: 0x20000000, hasta: 0x2002ffff, clase: 'sram' },
  { id: 'puerto-a', nombre: 'Puerto A', desde: 0x40020000, hasta: 0x400203ff, clase: 'periferico' },
  {
    id: 'bloque-de-control',
    nombre: 'Bloque de control del sistema',
    desde: 0xe000ed00,
    hasta: 0xe000ed3f,
    clase: 'del-procesador',
  },
];

export function ocupanteDe(chip: readonly Ocupante[], direccion: number): Ocupante | null {
  return chip.find(({ desde, hasta }) => desde <= direccion && direccion <= hasta) ?? null;
}

export const enHexadecimal = (numero: number): string =>
  `0x${numero.toString(16).toUpperCase().padStart(8, '0')}`;

/** Lee una dirección como la escribiría una persona; `null` si no lo es o no cabe en 32 bits. */
export function leerDireccion(texto: string): number | null {
  const limpio = texto.replace(/\s/gu, '');
  const cifras = /^0x([0-9a-f]+)$/iu.exec(limpio)?.[1];
  const numero =
    cifras !== undefined
      ? Number.parseInt(cifras, 16)
      : /^\d+$/u.test(limpio)
        ? Number.parseInt(limpio, 10)
        : /^[0-9a-f]+$/iu.test(limpio)
          ? Number.parseInt(limpio, 16)
          : Number.NaN;
  return esDireccion(numero) ? numero : null;
}
