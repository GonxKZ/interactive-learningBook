/**
 * Un entero escrito como varint y vuelto a leer. Primero se corta en trozos de siete bits, empezando por los de abajo, y
 * cada trozo se va en un byte con el aviso de si viene otro. Después se lee al revés: byte a byte, hasta el que dice que
 * ya no hay más.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

/** Con qué tipo de Protobuf se escribe. `sint32` cambia antes el número por otro, con ZigZag. */
export type Como = 'uint64' | 'int32' | 'sint32';

export interface Configuracion {
  /** En decimal y como texto: hay enteros de 64 bits que no caben en un número de JavaScript. */
  readonly numero: string;
  readonly como: Como;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** Lo que hay que mandar, en binario y sin ceros delante. */
  readonly bits: string;
  readonly bytes: readonly number[];
  /** Cuántos de esos bytes se han vuelto a leer. */
  readonly leidos: number;
}

export interface Accion {
  readonly tipo: 'cortar' | 'leer';
}

export type Suceso =
  | {
      readonly tipo: 'corta';
      readonly lugar: number;
      readonly trozo: string;
      readonly byte: number;
      /** Los bits que quedan por mandar; vacío si ya no hay más. */
      readonly quedan: string;
    }
  | {
      readonly tipo: 'lee';
      readonly lugar: number;
      readonly byte: number;
      /** Lo que se lleva leído, en decimal. */
      readonly suma: string;
      readonly como: Como;
      /** El número de verdad, si este byte era el último. */
      readonly numero: string | null;
    }
  | { readonly tipo: 'no-procede'; readonly motivo: 'todo-escrito' | 'nada-que-leer' };

const POR_BYTE = 7;
const SIGUE = 0x80;
const LIMITES: Readonly<Record<Como, readonly [menor: bigint, mayor: bigint]>> = {
  uint64: [0n, 2n ** 64n - 1n],
  int32: [-(2n ** 31n), 2n ** 31n - 1n],
  sint32: [-(2n ** 31n), 2n ** 31n - 1n],
};

/** El número que hay escrito, o `null` si no es un entero o no cabe en el tipo. */
export function leerNumero(texto: string, como: Como): bigint | null {
  const limpio = texto.replaceAll(/[\s.]/gu, '').replace('−', '-');
  if (!/^-?\d{1,20}$/u.test(limpio)) return null;
  const numero = BigInt(limpio);
  const [menor, mayor] = LIMITES[como];
  return numero >= menor && numero <= mayor ? numero : null;
}

/** Lo que se manda de verdad: con `int32`, el número alargado a 64 bits; con `sint32`, el que le toca en ZigZag. */
export function queSeManda(numero: bigint, como: Como): bigint {
  if (como === 'sint32') return numero < 0n ? -2n * numero - 1n : 2n * numero;
  return BigInt.asUintN(64, numero);
}

/** El número del que sale lo que se ha mandado. */
export function queEra(mandado: bigint, como: Como): bigint {
  if (como === 'uint64') return mandado;
  if (como === 'int32') return BigInt.asIntN(64, mandado);
  return mandado % 2n === 0n ? mandado / 2n : -(mandado + 1n) / 2n;
}

/** Los bits que aún no han salido. */
export const pendientes = ({ bits, bytes }: Estado): string =>
  bits.slice(0, Math.max(0, bits.length - POR_BYTE * bytes.length));

/** Cuántos bytes va a ocupar. */
export const cuantosBytes = ({ bits }: Estado): number => Math.ceil(bits.length / POR_BYTE);

/** Los bits que se van en ese byte: siete, o los que queden si es el último. */
export function trozoDe({ bits }: Estado, lugar: number): string {
  const hasta = bits.length - POR_BYTE * lugar;
  return bits.slice(Math.max(0, hasta - POR_BYTE), Math.max(0, hasta));
}

/** Lo que dicen los primeros bytes, sin los avisos y cada trozo en su sitio. */
export const loLeido = ({ bytes, leidos }: Pick<Estado, 'bytes' | 'leidos'>): bigint =>
  bytes
    .slice(0, leidos)
    .reduce((suma, byte, lugar) => suma + (BigInt(byte % SIGUE) << BigInt(POR_BYTE * lugar)), 0n);

export const sigue = (byte: number): boolean => byte >= SIGUE;
export const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

function iniciar(configuracion: Configuracion): Estado {
  const numero = leerNumero(configuracion.numero, configuracion.como) ?? 0n;
  return {
    configuracion: { ...configuracion, numero: numero.toString() },
    bits: queSeManda(numero, configuracion.como).toString(2),
    bytes: [],
    leidos: 0,
  };
}

function cortar(estado: Estado): Transicion<Estado, Suceso> {
  if (pendientes(estado) === '') return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'todo-escrito' }] };
  const lugar = estado.bytes.length;
  const trozo = trozoDe(estado, lugar);
  const quedan = estado.bits.slice(0, Math.max(0, estado.bits.length - POR_BYTE * (lugar + 1)));
  const byte = Number.parseInt(trozo, 2) + (quedan === '' ? 0 : SIGUE);
  return {
    estado: { ...estado, bytes: [...estado.bytes, byte] },
    sucesos: [{ tipo: 'corta', lugar, trozo, byte, quedan }],
  };
}

function leer(estado: Estado): Transicion<Estado, Suceso> {
  const { bytes, leidos, configuracion } = estado;
  const byte = bytes[leidos];
  // Sin el último, no se sabe si detrás viene otro o si es que todavía no ha llegado.
  if (byte === undefined || pendientes(estado) !== '')
    return { estado, sucesos: [{ tipo: 'no-procede', motivo: 'nada-que-leer' }] };
  const nuevo = { ...estado, leidos: leidos + 1 };
  const suma = loLeido(nuevo);
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'lee',
        lugar: leidos,
        byte,
        suma: suma.toString(),
        como: configuracion.como,
        numero: sigue(byte) ? null : queEra(suma, configuracion.como).toString(),
      },
    ],
  };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Solo el último byte lleva un 0 delante',
    seCumple: (estado) =>
      estado.bytes.every(
        (byte, lugar) => sigue(byte) === (lugar < estado.bytes.length - 1 || pendientes(estado) !== ''),
      ),
  },
  {
    nombre: 'Los trozos, puestos cada uno en su sitio, son los bits de abajo del número',
    seCumple: ({ bits, bytes }) =>
      loLeido({ bytes, leidos: bytes.length }) ===
      BigInt.asUintN(POR_BYTE * bytes.length, BigInt(`0b${bits}`)),
  },
  {
    nombre: 'Al acabar de leer sale el número que se escribió',
    seCumple: (estado) => {
      const { configuracion, bytes, leidos } = estado;
      const acabado = leidos > 0 && leidos === bytes.length && pendientes(estado) === '';
      return !acabado || queEra(loLeido(estado), configuracion.como).toString() === configuracion.numero;
    },
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-codificar-varint',
  iniciar,
  reducir: (estado, { tipo }) => (tipo === 'cortar' ? cortar(estado) : leer(estado)),
  siguiente: (estado) => {
    if (pendientes(estado) !== '') return { tipo: 'cortar' };
    return estado.leidos < estado.bytes.length ? { tipo: 'leer' } : null;
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
