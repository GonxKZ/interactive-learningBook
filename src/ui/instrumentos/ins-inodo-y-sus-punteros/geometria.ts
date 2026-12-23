/** Las cuentas del dibujo: dónde queda cada puntero, qué parte de un bloque se sigue y qué byte se pide con la mano. */
import { PUNTEROS_DIRECTOS } from '#dominio/instrumentos/comun-discos/ext2.ts';
import {
  mayorArchivo,
  primerTrozoDe,
  punterosPorBloque,
} from '#dominio/instrumentos/ins-inodo-y-sus-punteros/geometria.ts';
import type { Configuracion, Parada } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/lectura.ts';

/** Los punteros del inodo van en dos renglones: ocho en el primero y, en el segundo, cuatro y los tres especiales. */
const EN_EL_PRIMERO = 8;
/** Lo que ocupa en el segundo un puntero directo y uno especial, sobre 1000. */
const [DIRECTO, ESPECIAL] = [100, 200];

/** El centro de un puntero del inodo, sobre 1000. */
export function centroDelPuntero(orden: number): number {
  if (orden < EN_EL_PRIMERO) return (1000 * (orden + 0.5)) / EN_EL_PRIMERO;
  if (orden < PUNTEROS_DIRECTOS) return DIRECTO * (orden - EN_EL_PRIMERO + 0.5);
  return DIRECTO * (PUNTEROS_DIRECTOS - EN_EL_PRIMERO) + ESPECIAL * (orden - PUNTEROS_DIRECTOS + 0.5);
}

/** Qué se lee de cada parada del camino: uno de sus punteros o, en la última, el byte que se ha pedido. */
export interface Lugar {
  readonly orden: number;
  readonly total: number;
}

export function lugarEn(
  { posicion, bytesPorBloque }: Pick<Configuracion, 'posicion' | 'bytesPorBloque'>,
  camino: readonly Parada[],
  parada: number,
): Lugar {
  const siguiente = camino[parada + 1];
  return siguiente === undefined
    ? { orden: (posicion ?? 0) % bytesPorBloque, total: bytesPorBloque }
    : { orden: siguiente.puntero, total: punterosPorBloque(bytesPorBloque) };
}

/** El centro de un puntero o de un byte dentro de su bloque, sobre 1000. */
export const centroDe = ({ orden, total }: Lugar): number => (1000 * (orden + 0.5)) / total;

const redondo = (numero: number): number => Math.round(numero * 10) / 10;

/** Dos rayas que se abren: lo que cabe en un puntero es un bloque entero. */
export const abanico = (desde: number): string => `M${redondo(desde)} 0L1 100M${redondo(desde)} 0L999 100`;

export interface Tramo {
  /** Los que se alcanzan con los doce directos, o con el puntero de ese nombre. */
  readonly con: 'directos' | 'indirecto' | 'doble' | 'triple';
  /** Entre 0 y 1000. */
  readonly desde: number;
  readonly hasta: number;
}

const CON = ['directos', 'indirecto', 'doble', 'triple'] as const;

/** Qué parte del archivo se alcanza con cada clase de puntero. */
export function tramosDe({
  tamano,
  bytesPorBloque,
}: Pick<Configuracion, 'tamano' | 'bytesPorBloque'>): readonly Tramo[] {
  if (tamano === 0) return [];
  const sobreMil = (nivel: number): number =>
    Math.min(1000, (1000 * primerTrozoDe(nivel, bytesPorBloque) * bytesPorBloque) / tamano);
  return CON.map((con, nivel) => ({ con, desde: sobreMil(nivel), hasta: sobreMil(nivel + 1) })).filter(
    ({ desde, hasta }) => hasta > desde,
  );
}

/** El byte que queda a esa altura del archivo, de 0 a 1. */
export const byteEn = (tamano: number, parte: number): number =>
  Math.max(0, Math.min(tamano - 1, Math.floor(tamano * parte)));

const UNIDADES: Readonly<Record<string, number>> = { '': 1, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 };

/** «49 153», «64 MiB». `null` si no es una cantidad de bytes. */
export function leerBytes(escrito: string): number | null {
  const [, cifras = '', unidad = ''] =
    /^([\d.\s]+?)\s*(kib|mib|gib|)$/u.exec(escrito.trim().toLowerCase()) ?? [];
  const numero = Number(cifras.replace(/[.\s]/gu, ''));
  const bytes = numero * (UNIDADES[unidad] ?? 1);
  return cifras === '' || !Number.isSafeInteger(bytes) ? null : bytes;
}

/** La misma configuración con otro tamaño. Si el byte pedido queda fuera, se pide el último. */
export function conTamano(configuracion: Configuracion, tamano: number): Configuracion {
  const { posicion, bytesPorBloque } = configuracion;
  const cabe = Math.min(tamano, mayorArchivo(bytesPorBloque));
  return {
    ...configuracion,
    tamano: cabe,
    posicion: cabe === 0 ? null : Math.min(posicion ?? cabe - 1, cabe - 1),
  };
}
