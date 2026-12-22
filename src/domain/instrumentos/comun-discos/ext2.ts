/**
 * Cómo se lee un sistema de archivos ext2: qué significa cada byte de un disco como los de `disco.ts`.
 *
 * Los desplazamientos son los de la estructura en disco de ext2. Las pruebas comparan lo que sale de aquí
 * con lo que dicen `dumpe2fs` y `debugfs` del mismo disco.
 */
import {
  BYTES_DE_UN_BLOQUE,
  BLOQUES_DEL_DISCO,
  byteDelDisco,
  numeroDelDisco,
  textoDelDisco,
} from './disco.ts';
import type { NombreDeDisco } from './disco.ts';

export const INODO_RAIZ = 2;
export const SITIO_DEL_SUPERBLOQUE = 1024;
export const PUNTEROS_DIRECTOS = 12;
export const PUNTEROS_POR_BLOQUE = BYTES_DE_UN_BLOQUE / 4;

/** Dónde empiezan los punteros dentro del inodo. */
export const SITIO_DE_LOS_PUNTEROS = 40;

export interface Superbloque {
  readonly inodos: number;
  readonly bloques: number;
  readonly bloquesLibres: number;
  readonly inodosLibres: number;
  readonly bytesPorBloque: number;
  readonly firma: number;
  readonly bytesPorInodo: number;
}

export function leerSuperbloque(disco: NombreDeDisco): Superbloque {
  const campo = (desplazamiento: number, bytes = 4): number =>
    numeroDelDisco(disco, SITIO_DEL_SUPERBLOQUE + desplazamiento, bytes);
  return {
    inodos: campo(0),
    bloques: campo(4),
    bloquesLibres: campo(12),
    inodosLibres: campo(16),
    // El disco guarda cuántas veces hay que doblar 1024.
    bytesPorBloque: 1024 * 2 ** campo(24),
    firma: campo(56, 2),
    bytesPorInodo: campo(88, 2),
  };
}

export interface Descriptor {
  readonly mapaDeBloques: number;
  readonly mapaDeInodos: number;
  readonly tablaDeInodos: number;
  readonly bloquesLibres: number;
  readonly inodosLibres: number;
  readonly directorios: number;
}

export function leerDescriptor(disco: NombreDeDisco): Descriptor {
  const campo = (desplazamiento: number, bytes: number): number =>
    numeroDelDisco(disco, BYTES_DE_UN_BLOQUE + desplazamiento, bytes);
  return {
    mapaDeBloques: campo(0, 4),
    mapaDeInodos: campo(4, 4),
    tablaDeInodos: campo(8, 4),
    bloquesLibres: campo(12, 2),
    inodosLibres: campo(14, 2),
    directorios: campo(16, 2),
  };
}

/** En qué byte del disco empieza un inodo. Se numeran desde el 1. */
export function sitioDelInodo(disco: NombreDeDisco, numero: number): number {
  return (
    leerDescriptor(disco).tablaDeInodos * BYTES_DE_UN_BLOQUE +
    (numero - 1) * leerSuperbloque(disco).bytesPorInodo
  );
}

export type TipoDeInodo = 'archivo' | 'directorio' | 'enlace-simbolico' | 'libre';

export interface Inodo {
  readonly numero: number;
  readonly tipo: TipoDeInodo;
  readonly permisos: number;
  readonly usuario: number;
  readonly grupo: number;
  readonly bytes: number;
  /** En cuántas entradas de directorio aparece. */
  readonly nombres: number;
  /** Lo que ocupa en trozos de 512 bytes, contando los bloques de punteros. */
  readonly sectores: number;
  /** Segundos desde el principio de 1970. */
  readonly modificado: number;
  readonly directos: readonly number[];
  readonly indirecto: number;
  readonly doble: number;
  readonly triple: number;
  /** La ruta que guarda un enlace simbólico corto en el sitio de los punteros. */
  readonly ruta: string | null;
}

const TIPOS: Readonly<Record<number, TipoDeInodo>> = {
  4: 'directorio',
  8: 'archivo',
  10: 'enlace-simbolico',
};

export function inodoDelDisco(disco: NombreDeDisco, numero: number): Inodo {
  const sitio = sitioDelInodo(disco, numero);
  const campo = (desplazamiento: number, bytes: number): number =>
    numeroDelDisco(disco, sitio + desplazamiento, bytes);
  const modo = campo(0, 2);
  const tipo = TIPOS[Math.floor(modo / 0o10000)] ?? 'libre';
  const bytes = campo(4, 4);
  const conRuta = tipo === 'enlace-simbolico';
  const puntero = (orden: number): number => (conRuta ? 0 : campo(SITIO_DE_LOS_PUNTEROS + 4 * orden, 4));
  return {
    numero,
    tipo,
    permisos: modo % 0o10000,
    usuario: campo(2, 2),
    grupo: campo(24, 2),
    bytes,
    nombres: campo(26, 2),
    sectores: campo(28, 4),
    modificado: campo(16, 4),
    directos: conRuta ? [] : Array.from({ length: PUNTEROS_DIRECTOS }, (_, orden) => puntero(orden)),
    indirecto: puntero(PUNTEROS_DIRECTOS),
    doble: puntero(PUNTEROS_DIRECTOS + 1),
    triple: puntero(PUNTEROS_DIRECTOS + 2),
    ruta: conRuta ? textoDelDisco(disco, sitio + SITIO_DE_LOS_PUNTEROS, bytes) : null,
  };
}

export interface BloquesDeUnInodo {
  /** Los bloques con el contenido, en el orden del archivo. */
  readonly datos: readonly number[];
  readonly punteros: readonly number[];
}

/** Ningún archivo de estos discos llega al puntero doble. */
export function bloquesDelInodo(disco: NombreDeDisco, numero: number): BloquesDeUnInodo {
  const { directos, indirecto } = inodoDelDisco(disco, numero);
  const ocupados = (punteros: readonly number[]): readonly number[] => punteros.filter((n) => n !== 0);
  if (indirecto === 0) return { datos: ocupados(directos), punteros: [] };
  const delIndirecto = Array.from({ length: PUNTEROS_POR_BLOQUE }, (_, orden) =>
    numeroDelDisco(disco, indirecto * BYTES_DE_UN_BLOQUE + 4 * orden, 4),
  );
  return { datos: ocupados([...directos, ...delIndirecto]), punteros: [indirecto] };
}

export interface Entrada {
  /** En qué byte del disco empieza. */
  readonly posicion: number;
  readonly inodo: number;
  /** Cuántos bytes hay hasta la entrada siguiente. */
  readonly ocupa: number;
  readonly tipo: number;
  readonly nombre: string;
}

/** Las parejas de nombre e inodo que hay en un bloque de un directorio. */
export function entradasDelBloque(disco: NombreDeDisco, bloque: number): readonly Entrada[] {
  const entradas: Entrada[] = [];
  const fin = (bloque + 1) * BYTES_DE_UN_BLOQUE;
  let posicion = bloque * BYTES_DE_UN_BLOQUE;
  while (posicion < fin) {
    const ocupa = numeroDelDisco(disco, posicion + 4, 2);
    if (ocupa === 0) break;
    entradas.push({
      posicion,
      inodo: numeroDelDisco(disco, posicion, 4),
      ocupa,
      tipo: byteDelDisco(disco, posicion + 7),
      nombre: textoDelDisco(disco, posicion + 8, byteDelDisco(disco, posicion + 6)),
    });
    posicion += ocupa;
  }
  return entradas;
}

const bitDelMapa = (disco: NombreDeDisco, bloqueDelMapa: number, orden: number): boolean => {
  const byte = byteDelDisco(disco, bloqueDelMapa * BYTES_DE_UN_BLOQUE + Math.floor(orden / 8));
  return Math.floor(byte / 2 ** (orden % 8)) % 2 === 1;
};

export function bloqueOcupado(disco: NombreDeDisco, bloque: number): boolean {
  return bitDelMapa(disco, leerDescriptor(disco).mapaDeBloques, bloque);
}

/** Los inodos se numeran desde el 1, y el primer bit del mapa es el del inodo 1. */
export function estaEnUso(disco: NombreDeDisco, inodo: number): boolean {
  return bitDelMapa(disco, leerDescriptor(disco).mapaDeInodos, inodo - 1);
}

export type Papel =
  | { readonly clase: 'superbloque' | 'descriptor' | 'mapa-de-bloques' | 'mapa-de-inodos' | 'libre' }
  | { readonly clase: 'tabla'; readonly primero: number; readonly ultimo: number }
  | { readonly clase: 'datos'; readonly inodo: number; readonly orden: number }
  | { readonly clase: 'punteros'; readonly inodo: number };

function papeles(disco: NombreDeDisco): readonly Papel[] {
  const lista = Array.from({ length: BLOQUES_DEL_DISCO }, (): Papel => ({ clase: 'libre' }));
  const { mapaDeBloques, mapaDeInodos, tablaDeInodos } = leerDescriptor(disco);
  const { inodos, bytesPorInodo } = leerSuperbloque(disco);
  lista[0] = { clase: 'superbloque' };
  lista[1] = { clase: 'descriptor' };
  lista[mapaDeBloques] = { clase: 'mapa-de-bloques' };
  lista[mapaDeInodos] = { clase: 'mapa-de-inodos' };
  const porBloque = BYTES_DE_UN_BLOQUE / bytesPorInodo;
  for (let primero = 1; primero <= inodos; primero += porBloque) {
    lista[tablaDeInodos + (primero - 1) / porBloque] = {
      clase: 'tabla',
      primero,
      ultimo: primero + porBloque - 1,
    };
  }
  for (let inodo = 1; inodo <= inodos; inodo += 1) {
    const { datos, punteros } = bloquesDelInodo(disco, inodo);
    for (const [orden, bloque] of datos.entries()) lista[bloque] = { clase: 'datos', inodo, orden };
    for (const bloque of punteros) lista[bloque] = { clase: 'punteros', inodo };
  }
  return lista;
}

const conocidos: Readonly<Record<NombreDeDisco, readonly Papel[]>> = {
  sencillo: papeles('sencillo'),
  'con-enlaces': papeles('con-enlaces'),
};

/** Para qué sirve un bloque, según lo que dicen el superbloque, el descriptor y los inodos. */
export function papelDelBloque(disco: NombreDeDisco, bloque: number): Papel {
  return conocidos[disco][bloque] ?? { clase: 'libre' };
}
